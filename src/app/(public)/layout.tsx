import { App } from "./App";

export default function layout({ children }: { readonly children: React.ReactNode }) {
  return <App>{children}</App>;
}
