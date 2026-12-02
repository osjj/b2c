import test from 'node:test'
import assert from 'node:assert/strict'
import { getEmbeddingConfig } from './embeddings'

test('getEmbeddingConfig prefers dedicated embedding environment variables', () => {
  const config = getEmbeddingConfig({
    EMBEDDING_BASE_URL: 'https://embeddings.example.test/v1',
    EMBEDDING_API_KEY: 'dashscope-key',
    EMBEDDING_MODEL: 'fixture-model',
    OPENAI_API_ENDPOINT: 'http://127.0.0.1:8317',
    OPENAI_API_KEY: 'openai-key',
  })

  assert.deepEqual(config, {
    apiEndpoint: 'https://embeddings.example.test/v1',
    apiKey: 'dashscope-key',
    model: 'fixture-model',
  })
})

test('getEmbeddingConfig defaults to the DashScope model without borrowing a different service key', () => {
  const config = getEmbeddingConfig({
    OPENAI_API_ENDPOINT: 'http://127.0.0.1:8317',
    OPENAI_API_KEY: 'openai-key',
  })

  assert.deepEqual(config, {
    apiEndpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    apiKey: '',
    model: 'text-embedding-v4',
  })
})
