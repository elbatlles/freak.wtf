import { setCompanionOut } from './preference'

let isCalling = false

/** Has Angel come, from wherever he is, and listen to a question */
export const callAngel = () => {
  isCalling = true
  setCompanionOut(true)
}

/** Whether somebody called him. It is answered only once. */
export const answerCall = () => {
  const wasCalling = isCalling
  isCalling = false
  return wasCalling
}
