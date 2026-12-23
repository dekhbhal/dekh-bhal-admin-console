import type { Metadata } from "next";
import Link from "next/link";
import { ApiProblemState } from "@/components/shared/api-problem-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { CategoryDialog } from "@/features/catalog/components/category-dialog";
import { PriceForm } from "@/features/catalog/components/price-form";
import { PriceHistoryTable } from "@/features/catalog/components/price-history-table";
import { RequirementsEditor } from "@/features/catalog/components/requirements-editor";
import { SubDialog } from "@/features/catalog/components/sub-dialog";
import { ToggleActive } from "@/features/catalog/components/toggle-active";
import { adminApi } from "@/lib/api/client";
import { loadPage } from "@/lib/api/page-load";
import { hasPermission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/require-permission";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Catalog" };

function first(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

function parseId(value?: string) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : undefined;
}

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requirePermission("catalog:view");
  const canManage = hasPermission(session.permissions, "catalog:manage");
  const canPrice = hasPermission(session.permissions, "price:manage");
  const canViewRequirements = hasPermission(session.permissions, "verification:view");

  const params = await searchParams;
  const categoriesResult = await loadPage(adminApi.categories(session.token));

  if (categoriesResult.problem || !categoriesResult.data) {
    return (
      <>
        <PageHeader title="Catalog" description="Categories, sub-categories and prices." />
        {categoriesResult.problem ? (
          <ApiProblemState problem={categoriesResult.problem} title="Could not load the catalog" />
        ) : null}
      </>
    );
  }

  const categories = categoriesResult.data;
  const categoryId = parseId(first(params.category)) ?? categories[0]?.id;
  const category = categories.find((item) => item.id === categoryId) ?? categories[0];
  const subId =
    parseId(first(params.subcategory)) ?? category?.subCategories[0]?.id;
  const sub = category?.subCategories.find((item) => item.id === subId) ?? category?.subCategories[0];

  const [requirementsResult, pricesLoad] = await Promise.all([
    category && canViewRequirements
      ? adminApi.documentRequirements(session.token, category.id).then(
          (data) => ({ data }),
          () => ({ data: undefined }),
        )
      : Promise.resolve({ data: undefined }),
    sub ? loadPage(adminApi.priceHistory(session.token, sub.id)) : Promise.resolve(null),
  ]);

  return (
    <>
      <PageHeader
        title="Catalog"
        description="Category tree on the left; details, price form, price history and required documents on the right. Items are deactivated, never deleted."
        actions={canManage ? <CategoryDialog /> : null}
      />

      <div className="grid items-start gap-4 lg:grid-cols-[280px_1fr]">
        <nav aria-label="Categories" className="rounded-lg border bg-card p-2">
          <ul className="space-y-1">
            {categories.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/catalog?category=${item.id}`}
                  aria-current={category?.id === item.id ? "true" : undefined}
                  className={`flex items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-muted ${
                    category?.id === item.id ? "bg-muted font-medium" : ""
                  }`}
                >
                  {item.name}
                  <Badge variant={item.active ? "secondary" : "outline"}>
                    {item.active ? "Active" : "Inactive"}
                  </Badge>
                </Link>
                <ul className="ml-4 space-y-0.5 border-l pl-2">
                  {item.subCategories.map((child) => (
                    <li key={child.id}>
                      <Link
                        href={`/catalog?category=${item.id}&subcategory=${child.id}`}
                        aria-current={sub?.id === child.id && category?.id === item.id ? "true" : undefined}
                        className={`block rounded-md px-2 py-1 text-sm hover:bg-muted ${
                          sub?.id === child.id && category?.id === item.id ? "bg-muted font-medium" : ""
                        }`}
                      >
                        {child.name}
                        {!child.active ? <span className="ml-2 text-xs text-muted-foreground">inactive</span> : null}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          {categories.length === 0 ? (
            <p className="px-2 py-4 text-sm text-muted-foreground">No categories yet.</p>
          ) : null}
        </nav>

        {category ? (
          <div className="space-y-6">
            <section aria-labelledby="category-detail" className="rounded-lg border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 id="category-detail" className="text-lg font-semibold">
                    {category.name}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {category.code}
                    {category.requiresLicense ? " · Requires a license" : ""}
                  </p>
                  {category.description ? <p className="mt-1 text-sm">{category.description}</p> : null}
                </div>
                <div className="flex flex-wrap gap-1">
                  <Badge variant={category.active ? "secondary" : "outline"}>
                    {category.active ? "Active" : "Inactive"}
                  </Badge>
                  {canManage ? (
                    <>
                      <CategoryDialog category={category} />
                      <ToggleActive kind="category" id={category.id} active={category.active} label={category.name} />
                    </>
                  ) : null}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">Sub-categories</h3>
                {canManage ? <SubDialog categoryId={category.id} /> : null}
              </div>
              <ul className="mt-2 divide-y text-sm">
                {category.subCategories.length === 0 ? (
                  <li className="py-2 text-muted-foreground">No sub-categories yet.</li>
                ) : (
                  category.subCategories.map((child) => (
                    <li key={child.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <Link
                        href={`/catalog?category=${category.id}&subcategory=${child.id}`}
                        className={sub?.id === child.id ? "font-medium text-primary" : "hover:underline"}
                      >
                        {child.name}
                        {child.durationMinutes ? (
                          <span className="ml-2 text-xs text-muted-foreground">{child.durationMinutes} min</span>
                        ) : null}
                        <Badge variant={child.active ? "secondary" : "outline"} className="ml-2">
                          {child.active ? "Active" : "Inactive"}
                        </Badge>
                      </Link>
                      {canManage ? (
                        <span className="flex gap-1">
                          <SubDialog categoryId={category.id} sub={child} />
                          <ToggleActive kind="sub" id={child.id} active={child.active} label={child.name} />
                        </span>
                      ) : null}
                    </li>
                  ))
                )}
              </ul>
            </section>

            {sub ? (
              <section aria-labelledby="sub-detail" className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 id="sub-detail" className="font-semibold">
                    {sub.name} pricing
                  </h2>
                  {sub.currentPrice ? (
                    <p className="tabular text-sm">
                      Current: {sub.currentPrice.amount} {sub.currentPrice.currency} / {sub.currentPrice.unit}
                      <span className="ml-2 text-xs text-muted-foreground">
                        from {formatDateTime(sub.currentPrice.effectiveFrom)}
                      </span>
                    </p>
                  ) : (
                    <Badge variant="outline">No current price</Badge>
                  )}
                </div>
                {canPrice ? <PriceForm subCategoryId={sub.id} /> : null}
                {pricesLoad?.problem ? (
                  <ApiProblemState problem={pricesLoad.problem} title="Could not load price history" />
                ) : (
                  <PriceHistoryTable prices={pricesLoad?.data ?? []} />
                )}
              </section>
            ) : null}

            <section aria-labelledby="requirements" className="rounded-lg border bg-card p-4">
              <h2 id="requirements" className="font-semibold">
                Required documents
              </h2>
              <p className="mb-3 text-xs text-muted-foreground">
                Documents and validity each specialist in this category must provide.
              </p>
              {requirementsResult.data ? (
                <RequirementsEditor
                  categoryId={category.id}
                  initial={requirementsResult.data.items}
                  canManage={canManage}
                />
              ) : (
                <p className="text-sm text-muted-foreground">
                  {canViewRequirements
                    ? "Requirements could not be loaded right now."
                    : "Loading requirements needs the verification:view permission."}
                </p>
              )}
            </section>
          </div>
        ) : null}
      </div>
    </>
  );
}
