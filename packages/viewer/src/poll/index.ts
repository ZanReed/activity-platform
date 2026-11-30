// @activity/viewer/poll — the one polling loop (review C10 slice 2). A subpath,
// not the barrel: every caller is a lazy chunk, never the student shell.
export { startPoll, POLL_BACKOFF_MAX, type Poll, type PollOptions } from './poll.js';
export { usePoll } from './usePoll.js';
