/**
 * The status a script ends with when it did its work and left something only a person can
 * settle: a video the rules could not read, a stream scheduled for another day than its game.
 * Such a thing changes no file, so the daily workflow could not tell it from the working tree:
 * it asks for this status with `--fail-if-waiting`. Not 1, which Node ends with when a script
 * fails.
 */
export const WAITS_FOR_A_PERSON = 3;
