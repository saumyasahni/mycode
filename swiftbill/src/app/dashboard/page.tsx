import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Link from "next/link";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const userId = (session!.user as any).id;

  const [invoices, clients, user] = await Promise.all([
    prisma.invoice.findMany({
      where: { userId },
      include: { client: true },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.client.count({ where: { userId } }),
    prisma.user.findUnique({ where: { id: userId } }),
  ]);

  const allInvoices = await prisma.invoice.findMany({ where: { userId } });

  const totalRevenue = allInvoices
    .filter((i) => i.status === "paid")
    .reduce((sum, i) => sum + i.total, 0);

  const pendingAmount = allInvoices
    .filter((i) => i.status === "sent" || i.status === "pending")
    .reduce((sum, i) => sum + i.total, 0);

  const overdueCount = allInvoices.filter(
    (i) =>
      (i.status === "sent" || i.status === "pending") &&
      new Date(i.dueDate) < new Date()
  ).length;

  const stats = [
    {
      label: "Total Revenue",
      value: `$${totalRevenue.toLocaleString("en-US", { minimumFractionDigits: 2 })}`,
      sub: "All time paid invoices",
      color: "text-green-600",
    },
    {
      label: "Pending",
      value: `$${pendingAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}`,
      sub: "Awaiting payment",
      color: "text-yellow-600",
    },
    {
      label: "Total Invoices",
      value: allInvoices.length.toString(),
      sub: `${allInvoices.filter((i) => i.status === "paid").length} paid`,
      color: "text-brand-600",
    },
    {
      label: "Clients",
      value: clients.toString(),
      sub: overdueCount > 0 ? `${overdueCount} overdue invoices` : "All on track",
      color: overdueCount > 0 ? "text-red-600" : "text-gray-900",
    },
  ];

  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      paid: "badge-paid",
      sent: "badge-pending",
      pending: "badge-pending",
      draft: "badge-draft",
      overdue: "badge-overdue",
    };
    return map[status] || "badge-draft";
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back, {user?.name?.split(" ")[0] || "there"}
          </h1>
          <p className="text-gray-600 mt-1">
            Here&apos;s an overview of your business
          </p>
        </div>
        <Link href="/invoices/new" className="btn-primary">
          + New Invoice
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((s) => (
          <div key={s.label} className="card">
            <p className="text-sm font-medium text-gray-500">{s.label}</p>
            <p className={`text-3xl font-bold mt-2 ${s.color}`}>{s.value}</p>
            <p className="text-sm text-gray-500 mt-1">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Recent Invoices */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">
            Recent Invoices
          </h2>
          <Link
            href="/invoices"
            className="text-sm font-medium text-brand-600 hover:text-brand-500"
          >
            View all
          </Link>
        </div>

        {invoices.length === 0 ? (
          <div className="text-center py-12">
            <svg className="h-12 w-12 text-gray-300 mx-auto mb-4" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m6.75 12H9m1.5-12H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
            </svg>
            <p className="text-gray-500 mb-4">No invoices yet</p>
            <Link href="/invoices/new" className="btn-primary">
              Create your first invoice
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider pb-3">
                    Invoice
                  </th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider pb-3">
                    Client
                  </th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider pb-3">
                    Amount
                  </th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider pb-3">
                    Status
                  </th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider pb-3">
                    Due Date
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-gray-50">
                    <td className="py-3">
                      <Link
                        href={`/invoices/${inv.id}`}
                        className="font-medium text-brand-600 hover:text-brand-500"
                      >
                        #{inv.number}
                      </Link>
                    </td>
                    <td className="py-3 text-sm text-gray-600">
                      {inv.client.name}
                    </td>
                    <td className="py-3 text-sm font-medium text-gray-900">
                      ${inv.total.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3">
                      <span className={statusBadge(inv.status)}>
                        {inv.status.charAt(0).toUpperCase() + inv.status.slice(1)}
                      </span>
                    </td>
                    <td className="py-3 text-sm text-gray-500">
                      {new Date(inv.dueDate).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
