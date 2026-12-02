import { AppSidebar } from "@/components/shell";
import { Footer } from "@/components/footer";

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return <div className="app-shell">
    <AppSidebar />
    <div className="app-workspace">
      <main id="main" className="container" tabIndex={-1}>{children}</main>
      <Footer />
    </div>
  </div>;
}
