"""App-level tests using Streamlit's AppTest framework.

The OpenAI client is mocked in every test that reaches the API, so no
network access or real API key is needed.
"""

from pathlib import Path
from unittest.mock import MagicMock, patch

from openai import OpenAIError
from streamlit.testing.v1 import AppTest

APP_FILE = str(Path(__file__).resolve().parent.parent / "streamlit_app.py")
FAKE_KEY = "sk-test-not-a-real-key"


def make_app():
    return AppTest.from_file(APP_FILE)


def make_mock_openai(reply_chunks=("Hello", " there!"), error=None):
    """Build a mock OpenAI class whose streaming create() yields strings
    (st.write_stream concatenates them), or raises `error` if given."""
    client = MagicMock()
    if error is not None:
        client.chat.completions.create.side_effect = error
    else:
        client.chat.completions.create.return_value = iter(reply_chunks)
    openai_cls = MagicMock(return_value=client)
    return openai_cls, client


# --- API key gating -------------------------------------------------------


def test_no_api_key_shows_info_and_no_chat_input():
    at = make_app().run()
    assert not at.exception
    assert len(at.info) == 1
    assert "OpenAI API key" in at.info[0].value
    assert len(at.chat_input) == 0


def test_api_key_reveals_chat_input():
    with patch("openai.OpenAI", make_mock_openai()[0]):
        at = make_app().run()
        at.text_input[0].input(FAKE_KEY).run()
    assert not at.exception
    assert len(at.info) == 0
    assert len(at.chat_input) == 1


# --- Chat flow -------------------------------------------------------------


def test_prompt_appends_user_and_assistant_messages():
    openai_cls, _ = make_mock_openai(reply_chunks=("Hi", " human"))
    with patch("openai.OpenAI", openai_cls):
        at = make_app().run()
        at.text_input[0].input(FAKE_KEY).run()
        at.chat_input[0].set_value("Hello bot").run()

    assert not at.exception
    assert at.session_state.messages == [
        {"role": "user", "content": "Hello bot"},
        {"role": "assistant", "content": "Hi human"},
    ]
    roles = [m.name for m in at.chat_message]
    assert roles == ["user", "assistant"]


def test_full_history_is_sent_to_api():
    openai_cls, client = make_mock_openai()
    # Each turn needs a fresh stream, not a shared exhausted iterator.
    client.chat.completions.create.side_effect = lambda **kwargs: iter(["ok"])
    with patch("openai.OpenAI", openai_cls):
        at = make_app().run()
        at.text_input[0].input(FAKE_KEY).run()
        at.chat_input[0].set_value("First question").run()
        at.chat_input[0].set_value("Second question").run()

    assert not at.exception
    last_call = client.chat.completions.create.call_args
    assert last_call.kwargs["model"] == "gpt-3.5-turbo"
    assert last_call.kwargs["stream"] is True
    assert last_call.kwargs["messages"] == [
        {"role": "user", "content": "First question"},
        {"role": "assistant", "content": "ok"},
        {"role": "user", "content": "Second question"},
    ]


def test_history_persists_across_reruns():
    openai_cls, _ = make_mock_openai(reply_chunks=("answer",))
    with patch("openai.OpenAI", openai_cls):
        at = make_app().run()
        at.text_input[0].input(FAKE_KEY).run()
        at.chat_input[0].set_value("remember me").run()
        at.run()  # plain rerun, no new prompt

    assert not at.exception
    assert at.session_state.messages == [
        {"role": "user", "content": "remember me"},
        {"role": "assistant", "content": "answer"},
    ]
    # Both messages are re-rendered from session state on the rerun.
    assert len(at.chat_message) == 2


# --- Error handling --------------------------------------------------------


def test_api_error_shows_friendly_message():
    openai_cls, _ = make_mock_openai(error=OpenAIError("Incorrect API key provided"))
    with patch("openai.OpenAI", openai_cls):
        at = make_app().run()
        at.text_input[0].input(FAKE_KEY).run()
        at.chat_input[0].set_value("Hello?").run()

    assert not at.exception
    assert len(at.error) == 1
    assert "Incorrect API key provided" in at.error[0].value
    # The failed turn keeps the user message but no assistant reply.
    assert at.session_state.messages == [
        {"role": "user", "content": "Hello?"},
    ]
