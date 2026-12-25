FROM python:3.14-slim
RUN python -m pip install --no-cache-dir w2-obbba-mcp==1.0.0
USER 65534
CMD ["w2-obbba-mcp", "--transport", "http", "--host", "0.0.0.0", "--online"]
