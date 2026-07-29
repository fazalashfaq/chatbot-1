# 💬 Chatbot template

A simple Streamlit app that shows how to build a chatbot using OpenAI's GPT-3.5.

[![Open in Streamlit](https://static.streamlit.io/badges/streamlit_badge_black_white.svg)](https://chatbot-template.streamlit.app/)

### How to run it on your own machine

1. Install the requirements

   ```
   $ pip install -r requirements.txt
   ```

2. Run the app

   ```
   $ streamlit run streamlit_app.py
   ```

### How to run the tests

1. Install the dev requirements

   ```
   $ pip install -r requirements-dev.txt
   ```

2. Run pytest

   ```
   $ pytest tests/
   ```

The tests use [Streamlit's AppTest framework](https://docs.streamlit.io/develop/api-reference/app-testing) with a mocked OpenAI client, so no API key or network access is needed. They also run automatically in CI on every pull request.
