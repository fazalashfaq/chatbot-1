from chat_utils import build_api_messages


def test_empty_history():
    assert build_api_messages([]) == []


def test_preserves_order_and_roles():
    history = [
        {"role": "user", "content": "Hi"},
        {"role": "assistant", "content": "Hello!"},
        {"role": "user", "content": "How are you?"},
    ]
    assert build_api_messages(history) == history


def test_strips_extra_keys():
    history = [
        {"role": "user", "content": "Hi", "timestamp": "2026-07-29"},
    ]
    assert build_api_messages(history) == [{"role": "user", "content": "Hi"}]
