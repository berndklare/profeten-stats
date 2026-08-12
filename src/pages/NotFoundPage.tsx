import { Button } from "@radix-ui/themes";
import { Link } from "@tanstack/react-router";
import { EmptyState } from "../components/EmptyState/EmptyState";
import { getFirstStatPage } from "../stats/statPages";

export function NotFoundPage() {
  const firstPage = getFirstStatPage();

  return (
    <EmptyState
      heading="Fant ikke siden"
      message="Siden du ser etter finnes ikke."
      action={
        <Button asChild size="3" mt="2">
          <Link to="/$statSlug" params={{ statSlug: firstPage.slug }}>
            Til {firstPage.titleNo}
          </Link>
        </Button>
      }
    />
  );
}
