import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { logout } from "@/features/auth/actions";
import { Brand } from "./brand";

type TopbarProps = {
  name: string;
  roles: string[];
  mock: boolean;
};

export function Topbar({ name, roles, mock }: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b bg-card/85 backdrop-blur">
      <div className="flex h-14 items-center gap-3 px-4 md:px-6">
        <Brand />
        <div className="ml-auto flex items-center gap-3">
          {mock ? (
            <Badge variant="outline" title="The local mock API is serving this session.">
              Local mock
            </Badge>
          ) : null}
          <div className="hidden text-right sm:block">
            <p className="text-xs font-medium leading-4">{name}</p>
            <p className="text-[11px] leading-4 text-muted-foreground">{roles.join(", ")}</p>
          </div>
          <form action={logout}>
            <Button type="submit" variant="ghost" size="sm">
              Sign out
            </Button>
          </form>
        </div>
      </div>
    </header>
  );
}
