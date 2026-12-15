// react-dom/server.browser has the same API as react-dom/server (types in @types/react-dom).
declare module "react-dom/server.browser" {
  export { renderToReadableStream } from "react-dom/server";
}
