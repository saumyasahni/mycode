import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Link from "next/link";

export default async function ClientsPage() {
  const session = await getServerSession(authOptions);
  const userId = (session!.user as any).id;

  const clients = await prisma.client.findMany({
    where: { userId },
    include: {
      _count: { select: { invoices: true } },
      invoices: {
        select: { total: true, status: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Clients</h1>
          <p className="text-gray-600 mt-1">Manage your client relationships</p>
        </div>
        <Link href="/clients/new" className="btn-primary">
          + New Client
        </Link>
      </div>

      {clients.length === 0 ? (
        <div className="card text-center py-16">
          <svg className="h-16 w-16 text-gray-300 mx-auto mb-4" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
          </svg>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No clients yet
          </h3>
          <p className="text-gray-500 mb-6">
            Add your first client to start creating invoices
          </p>
          <Link href="/clients/new" className="btn-primary">
            Add Client
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {clients.map((client) => {
            const totalBilled = client.invoices.reduce(
              (sum, inv) => sum + inv.total,
              0
            );
            const totalPaid = client.invoices
              .filter((inv) => inv.status === "paid")
              .reduce((sum, inv) => sum + inv.total, 0);

            return (
              <div key={client.id} className="card hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {client.name}
                    </h3>
                    <p className="text-sm text-gray-500">{client.email}</p>
                    {client.company && (
                      <p className="text-sm text-gray-400">{client.company}</p>
                    )}
                  </div>
                  <span className="text-xs text-gray-400">
                    {client._count.invoices} invoice
                    {client._count.invoices !== 1 ? "s" : ""}
                  </span>
                </div>
                <div className="mt-4 pt-4 border-t border-gray-100 flex justify-between text-sm">
                  <div>
                    <p className="text-gray-500">Total billed</p>
                    <p className="font-semibold text-gray-900">
                      ${totalBilled.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-gray-500">Paid</p>
                    <p className="font-semibold text-green-600">
                      ${totalPaid.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
