"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

interface InvoiceData {
  id: string;
  number: string;
  status: string;
  issueDate: string;
  dueDate: string;
  notes: string | null;
  subtotal: number;
  tax: number;
  total: number;
  client: {
    id: string;
    name: string;
    email: string;
    company: string | null;
    address: string | null;
    phone: string | null;
  };
  user: {
    name: string | null;
    businessName: string | null;
    businessEmail: string | null;
    businessPhone: string | null;
    businessAddr: string | null;
  };
  items: {
    id: string;
    description: string;
    quantity: number;
    rate: number;
    amount: number;
  }[];
}

export default function InvoiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [invoice, setInvoice] = useState<InvoiceData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchInvoice = useCallback(async () => {
    try {
      const res = await fetch(`/api/invoices/${params.id}`);
      if (!res.ok) {
        router.push("/invoices");
        return;
      }
      const data = await res.json();
      setInvoice(data);
    } catch {
      router.push("/invoices");
    } finally {
      setLoading(false);
    }
  }, [params.id, router]);

  useEffect(() => {
    fetchInvoice();
  }, [fetchInvoice]);

  async function updateStatus(status: string) {
    await fetch(`/api/invoices/${params.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    fetchInvoice();
  }

  async function deleteInvoice() {
    if (!confirm("Are you sure you want to delete this invoice?")) return;
    await fetch(`/api/invoices/${params.id}`, { method: "DELETE" });
    router.push("/invoices");
  }

  function downloadPDF() {
    if (!invoice) return;

    // Dynamic import to avoid SSR issues
    import("jspdf").then(({ jsPDF }) => {
      import("jspdf-autotable").then(({ default: autoTable }) => {
        const doc = new jsPDF();

        // Header
        doc.setFontSize(24);
        doc.setTextColor(37, 99, 235);
        doc.text("INVOICE", 20, 30);

        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text(
          invoice.user.businessName || invoice.user.name || "Your Business",
          20,
          40
        );
        if (invoice.user.businessEmail) doc.text(invoice.user.businessEmail, 20, 46);
        if (invoice.user.businessPhone) doc.text(invoice.user.businessPhone, 20, 52);
        if (invoice.user.businessAddr) doc.text(invoice.user.businessAddr, 20, 58);

        // Invoice details
        doc.setFontSize(10);
        doc.setTextColor(50, 50, 50);
        doc.text(`Invoice: #${invoice.number}`, 130, 30);
        doc.text(
          `Date: ${new Date(invoice.issueDate).toLocaleDateString()}`,
          130,
          36
        );
        doc.text(
          `Due: ${new Date(invoice.dueDate).toLocaleDateString()}`,
          130,
          42
        );
        doc.text(
          `Status: ${invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}`,
          130,
          48
        );

        // Bill to
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text("Bill To:", 20, 72);
        doc.setTextColor(50, 50, 50);
        doc.text(invoice.client.name, 20, 78);
        doc.text(invoice.client.email, 20, 84);
        if (invoice.client.company) doc.text(invoice.client.company, 20, 90);
        if (invoice.client.address) doc.text(invoice.client.address, 20, 96);

        // Table
        autoTable(doc, {
          startY: 108,
          head: [["Description", "Qty", "Rate", "Amount"]],
          body: invoice.items.map((item) => [
            item.description,
            item.quantity.toString(),
            `$${item.rate.toFixed(2)}`,
            `$${item.amount.toFixed(2)}`,
          ]),
          theme: "striped",
          headStyles: { fillColor: [37, 99, 235] },
          styles: { fontSize: 10 },
        });

        // Totals
        const finalY = (doc as any).lastAutoTable.finalY + 10;
        doc.setFontSize(10);
        doc.text("Subtotal:", 140, finalY);
        doc.text(`$${invoice.subtotal.toFixed(2)}`, 175, finalY, {
          align: "right",
        });

        if (invoice.tax > 0) {
          doc.text("Tax:", 140, finalY + 6);
          doc.text(`$${invoice.tax.toFixed(2)}`, 175, finalY + 6, {
            align: "right",
          });
        }

        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        const totalY = invoice.tax > 0 ? finalY + 14 : finalY + 8;
        doc.text("Total:", 140, totalY);
        doc.text(`$${invoice.total.toFixed(2)}`, 175, totalY, {
          align: "right",
        });

        // Notes
        if (invoice.notes) {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(9);
          doc.setTextColor(100, 100, 100);
          doc.text("Notes:", 20, totalY + 15);
          doc.text(invoice.notes, 20, totalY + 21);
        }

        doc.save(`${invoice.number}.pdf`);
      });
    });
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading invoice...</div>
      </div>
    );
  }

  if (!invoice) return null;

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
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <Link href="/invoices" className="text-gray-400 hover:text-gray-600">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
            </svg>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900">
                Invoice #{invoice.number}
              </h1>
              <span className={statusBadge(invoice.status)}>
                {invoice.status.charAt(0).toUpperCase() +
                  invoice.status.slice(1)}
              </span>
            </div>
            <p className="text-gray-600 mt-1">
              {invoice.client.name} &middot; $
              {invoice.total.toLocaleString("en-US", {
                minimumFractionDigits: 2,
              })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={downloadPDF} className="btn-secondary">
            Download PDF
          </button>
          {invoice.status === "draft" && (
            <button
              onClick={() => updateStatus("sent")}
              className="btn-primary"
            >
              Mark as Sent
            </button>
          )}
          {(invoice.status === "sent" || invoice.status === "pending") && (
            <button
              onClick={() => updateStatus("paid")}
              className="btn-primary"
            >
              Mark as Paid
            </button>
          )}
        </div>
      </div>

      {/* Invoice Preview */}
      <div className="card">
        <div className="flex justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-brand-600">INVOICE</h2>
            <p className="text-gray-600 mt-1">
              {invoice.user.businessName || invoice.user.name}
            </p>
            {invoice.user.businessEmail && (
              <p className="text-sm text-gray-500">
                {invoice.user.businessEmail}
              </p>
            )}
            {invoice.user.businessPhone && (
              <p className="text-sm text-gray-500">
                {invoice.user.businessPhone}
              </p>
            )}
          </div>
          <div className="text-right text-sm">
            <p className="font-medium text-gray-900">#{invoice.number}</p>
            <p className="text-gray-500">
              Issued: {new Date(invoice.issueDate).toLocaleDateString()}
            </p>
            <p className="text-gray-500">
              Due: {new Date(invoice.dueDate).toLocaleDateString()}
            </p>
          </div>
        </div>

        <div className="mb-8">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
            Bill To
          </p>
          <p className="font-medium text-gray-900">{invoice.client.name}</p>
          <p className="text-sm text-gray-600">{invoice.client.email}</p>
          {invoice.client.company && (
            <p className="text-sm text-gray-600">{invoice.client.company}</p>
          )}
          {invoice.client.address && (
            <p className="text-sm text-gray-600">{invoice.client.address}</p>
          )}
        </div>

        {/* Line Items Table */}
        <table className="w-full mb-6">
          <thead>
            <tr className="border-b-2 border-gray-200">
              <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider pb-2">
                Description
              </th>
              <th className="text-right text-xs font-medium text-gray-500 uppercase tracking-wider pb-2">
                Qty
              </th>
              <th className="text-right text-xs font-medium text-gray-500 uppercase tracking-wider pb-2">
                Rate
              </th>
              <th className="text-right text-xs font-medium text-gray-500 uppercase tracking-wider pb-2">
                Amount
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {invoice.items.map((item) => (
              <tr key={item.id}>
                <td className="py-3 text-sm text-gray-900">
                  {item.description}
                </td>
                <td className="py-3 text-sm text-gray-600 text-right">
                  {item.quantity}
                </td>
                <td className="py-3 text-sm text-gray-600 text-right">
                  ${item.rate.toFixed(2)}
                </td>
                <td className="py-3 text-sm font-medium text-gray-900 text-right">
                  ${item.amount.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div className="flex justify-end">
          <div className="w-64 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Subtotal</span>
              <span className="font-medium">
                ${invoice.subtotal.toFixed(2)}
              </span>
            </div>
            {invoice.tax > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Tax</span>
                <span className="font-medium">${invoice.tax.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold border-t border-gray-200 pt-2">
              <span>Total</span>
              <span>${invoice.total.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {invoice.notes && (
          <div className="mt-8 pt-6 border-t border-gray-100">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
              Notes
            </p>
            <p className="text-sm text-gray-600">{invoice.notes}</p>
          </div>
        )}
      </div>

      {/* Danger Zone */}
      <div className="mt-6 flex justify-end">
        <button onClick={deleteInvoice} className="text-sm text-red-600 hover:text-red-500">
          Delete this invoice
        </button>
      </div>
    </div>
  );
}
