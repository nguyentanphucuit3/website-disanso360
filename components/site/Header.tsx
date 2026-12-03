import { getSession } from "@/lib/auth";
import { Logo } from "./Logo";
import { NavMenu } from "./NavMenu";

export async function Header() {
  const session = await getSession();
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5">
      <div className="glass-blue mx-auto max-w-7xl px-4 py-3 sm:px-6">
        <div className="relative flex items-center justify-between gap-2 sm:gap-4">
          <Logo />
          <NavMenu session={session ? { role: session.role, fullName: session.fullName } : null} />
        </div>
      </div>
    </header>
  );
}
