import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-grid px-6 text-center">
      <Logo className="h-10 w-10" />
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
        <p className="mt-2 text-muted-foreground">
          This board or page doesn&apos;t exist, or you don&apos;t have access
          to it.
        </p>
      </div>
      <Link href="/">
        <Button>Back home</Button>
      </Link>
    </div>
  );
}
