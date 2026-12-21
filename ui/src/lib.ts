// The entry of the library build: the public API plus the stylesheet, which the build writes
// to dist/style.css. Inside this repository the web app imports index.ts and the stylesheet
// separately.
import './styles/index.css';

export * from './index';
