import { Playground } from './playground/Playground';
import { StudioApp } from './ui/StudioApp';

/** The studio is the app. The old playground stays at ?playground as a developer tool. */
export function App({ search = window.location.search }: { search?: string }) {
  return new URLSearchParams(search).has('playground') ? <Playground /> : <StudioApp />;
}
