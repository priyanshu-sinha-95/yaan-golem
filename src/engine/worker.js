// Runs the search off the main thread so the page never freezes.
import { search } from './search.js';

onmessage = ({ data }) => {
  const { state, history, time } = data;
  const { move } = search(state, { history, time, onInfo: info => postMessage({ info }) });
  postMessage({ move });
};
