"""The ShopMate AI shopping research StateGraph.

    USER QUERY
        |
        v
    QUERY UNDERSTANDING  (agent 1)
        |
        v
    INTENT CLASSIFICATION + CONDITIONAL ROUTER
        |
        +----------------+-----------------+
        v                v                 v
    DISCOVERY (2)   PRICE COMPARE (3)  REVIEW ANALYSIS (4)   <- parallel fan-out
        |                |                 |
        +----------------+-----------------+
                         v
          SPECIFICATION ANALYSIS (5)
                         |
                         v (conditional: skip ranking when pointless)
          RECOMMENDATION ENGINE (6)
                         |
                         v
             SHOPPING ADVISOR (7)
                         |
                         v
                 FINAL RESPONSE

- Conditional edges decide which branches run (no agent is called needlessly).
- Independent branches run in parallel via list-fan-out from the router.
- Every node catches its own errors; the graph always reaches the advisor.
- Checkpoints persist through PostgreSQL/SQLite (graph/checkpointer.py).
"""

import logging
from typing import Any, Awaitable, Callable, Optional

from langgraph.graph import END, START, StateGraph

from app.database.connection import SessionLocal
from app.graph import nodes, routing
from app.graph.checkpointer import get_checkpointer
from app.graph.state import ShoppingState, initial_state

logger = logging.getLogger("shopmate.graph")

#: Human-readable label for every node in the graph. Emitted as live
#: `stage` events over SSE so the UI can show real agent progress instead
#: of a generic spinner. Keys are the node names registered in
#: `build_graph()` below.
STAGE_LABELS: dict[str, str] = {
    "understand_node": "Understanding your request",
    routing.SEARCH: "Searching product providers",
    routing.COMPARE: "Comparing listed products",
    routing.REVIEW: "Analysing customer reviews",
    routing.SPEC: "Extracting specifications",
    routing.RECOMMEND: "Ranking recommendations",
    routing.ADVISE: "Writing shopping advice",
}

#: `on_stage(node, phase)` — phase is "start" (emitted by the node itself)
#: or "done" (emitted from the `updates` stream as it completes).
StageCallback = Callable[[str, str], Awaitable[None]]


async def _safe_stage(callback: Optional[StageCallback], node: str,
                      phase: str) -> None:
    """Progress reporting must never be able to fail a research run."""
    if callback is None:
        return
    try:
        await callback(node, phase)
    except Exception:  # noqa: BLE001
        logger.debug("stage_callback_failed node=%s phase=%s", node, phase,
                     exc_info=True)


def build_graph(checkpointer: Optional[Any] = None):
    """Compile the shopping research graph (pure function — easy to test)."""
    builder = StateGraph(ShoppingState)

    # --- nodes ------------------------------------------------------------
    builder.add_node("understand_node", nodes.understand_node)
    builder.add_node(routing.SEARCH, nodes.search_node)
    builder.add_node(routing.COMPARE, nodes.compare_node)
    builder.add_node(routing.REVIEW, nodes.review_node)
    builder.add_node(routing.SPEC, nodes.spec_node)
    builder.add_node(routing.RECOMMEND, nodes.recommend_node)
    builder.add_node(routing.ADVISE, nodes.advise_node)

    # --- edges ------------------------------------------------------------
    builder.add_edge(START, "understand_node")

    # Intent classification → conditional branch selection (fan-out allowed).
    builder.add_conditional_edges(
        "understand_node",
        routing.route_intent,
        [
            routing.SEARCH, routing.COMPARE, routing.REVIEW, routing.ADVISE,
        ],
    )

    # All stage-2 branches converge on specification analysis.
    builder.add_conditional_edges(
        routing.SEARCH, routing.after_branch, [routing.SPEC]
    )
    builder.add_conditional_edges(
        routing.COMPARE, routing.after_branch, [routing.SPEC]
    )
    builder.add_conditional_edges(
        routing.REVIEW, routing.after_branch, [routing.SPEC]
    )

    # spec → (recommend | advise) depending on intent.
    builder.add_conditional_edges(
        routing.SPEC, routing.after_spec, [routing.RECOMMEND, routing.ADVISE]
    )

    builder.add_edge(routing.RECOMMEND, routing.ADVISE)
    builder.add_edge(routing.ADVISE, END)

    return builder.compile(checkpointer=checkpointer)


# Compiled once with the persistent DB checkpointer.
_graph = None


def get_graph():
    global _graph
    if _graph is None:
        _graph = build_graph(checkpointer=get_checkpointer())
    return _graph


def reset_graph_cache() -> None:
    """Test helper — rebuild the compiled graph (e.g. after DB switch)."""
    global _graph
    _graph = None


async def run_research(
    query: str,
    user_id: Optional[str] = None,
    conversation_id: Optional[str] = None,
    history: Optional[list[dict[str, str]]] = None,
    prior_context: Optional[dict[str, Any]] = None,
    thread_id: Optional[str] = None,
    db: Optional[Any] = None,
    on_stage: Optional[StageCallback] = None,
) -> ShoppingState:
    """Invoke the graph for one research turn.

    `db` is passed through `configurable` so nodes share the request's
    session; it is never part of the checkpointed state.

    When `on_stage` is provided the run switches from `ainvoke` to
    `astream(stream_mode=["values", "updates"])`: each node announces its
    *start* through the callback (injected into `configurable`, read by
    `nodes._stage`) and its *completion* from the `updates` stream, giving
    the caller real live progress. The last `values` payload is returned as
    the final state — identical to what `ainvoke` would have produced.
    Without a callback the cheap single-shot path is used, so existing
    callers and tests are unchanged.
    """
    state = initial_state(
        query=query,
        user_id=user_id,
        conversation_id=conversation_id,
        history=history or [],
        prior_context=prior_context or {},
    )
    owns_session = db is None
    session = db or SessionLocal()
    # Checkpoint thread: unique per research turn unless the caller pins one.
    # Conversation memory flows through `history`/`prior_context` (loaded from
    # the DB by the API), so state never leaks between unrelated queries while
    # each run's checkpoint is still persisted for resume/audit.
    resolved_thread = thread_id or (
        f"{conversation_id}:{__import__('uuid').uuid4().hex[:8]}"
        if conversation_id else f"anon:{__import__('uuid').uuid4().hex[:8]}"
    )
    configurable: dict[str, Any] = {
        "thread_id": resolved_thread,
        "db": session,
    }
    if on_stage is not None:
        configurable["on_stage"] = on_stage
    config: dict[str, Any] = {"configurable": configurable}
    try:
        graph = get_graph()
        if on_stage is None:
            return await graph.ainvoke(state, config=config)  # type: ignore[return-value]

        final: Optional[ShoppingState] = None
        async for mode, payload in graph.astream(
            state, config=config, stream_mode=["values", "updates"]
        ):
            if mode == "values":
                final = payload
                continue
            # `updates` mode yields {node_name: partial_state} per super-step.
            for node_name in payload or {}:
                if node_name in STAGE_LABELS:
                    await _safe_stage(on_stage, node_name, "done")
        return final if final is not None else state  # type: ignore[return-value]
    finally:
        if owns_session:
            session.close()
