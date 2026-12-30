/**
 * False until the first page has hydrated. Entrance effects check it so they
 * don't hide server-rendered content the visitor is already looking at.
 */
export const pageState = { hydrated: false }
