const DEFAULT_MODEL = 'gpt-6-luna'

/**
 * The model that answers in the chat.
 *
 * @see https://developers.openai.com/api/docs/deprecations for the shutdowns
 */
export const getChatModel = (chosen = process.env.OPENAI_MODEL) => {
  if (chosen && chosen !== DEFAULT_MODEL) return { id: chosen }
  return {
    id: DEFAULT_MODEL,
    providerOptions: {
      // The installed SDK is older than this model: without `forceReasoning`
      // it drops the effort, and the model would think before every answer
      openai: { forceReasoning: true, reasoningEffort: 'none' }
    }
  }
}

/** Answers are a few sentences long: this only stops one that runs away */
export const MAX_ANSWER_TOKENS = 800
