"""Pure helper functions for the chatbot app, kept separate from the
Streamlit script so they can be unit-tested without running the app."""


def build_api_messages(session_messages):
    """Convert stored chat history into the payload for the OpenAI API.

    Only the `role` and `content` keys are sent, in conversation order,
    regardless of any extra keys stored in session state.
    """
    return [
        {"role": m["role"], "content": m["content"]}
        for m in session_messages
    ]
