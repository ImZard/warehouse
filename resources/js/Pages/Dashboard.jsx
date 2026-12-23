import { useEffect, useState } from "react";
import { Head, useForm } from "@inertiajs/react";
import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import DangerButton from "@/Components/DangerButton";
import InputError from "@/Components/InputError";
import InputLabel from "@/Components/InputLabel";
import Modal from "@/Components/Modal";
import PrimaryButton from "@/Components/PrimaryButton";
import QuickActionModal from "@/Components/QuickActionModal";
import SecondaryButton from "@/Components/SecondaryButton";
import StockCards, {
  formatRupiah,
  getProductMeta,
  LOW_STOCK_THRESHOLD,
} from "@/Components/StockCards";
import TextInput from "@/Components/TextInput";

function EditPriceModal({ product, onClose }) {
  const { data, setData, patch, processing, errors, clearErrors } = useForm({
    product: "",
    priceReal: "",
    priceWarung: "",
  });

  useEffect(() => {
    if (product) {
      clearErrors();
      setData({
        product: product.productName,
        priceReal: String(product.priceReal ?? 0),
        priceWarung: String(product.priceWarung ?? 0),
      });
    }
  }, [product]);

  const meta = getProductMeta(product?.productName ?? "");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!product || processing) {
      return;
    }
    patch(route("stok.price"), {
      preserveScroll: true,
      onSuccess: () => onClose(),
    });
  };

  return (
    <Modal show={Boolean(product)} maxWidth="sm" onClose={onClose}>
      <form onSubmit={handleSubmit} className="p-6">
        <h2 className="text-lg font-semibold text-gray-900">
          Atur Harga — {meta.label}
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Atur harga jual langsung dan harga distribusi warung per {meta.unit}.
        </p>

        <div className="mt-4">
          <InputLabel htmlFor="priceRealInput" value="Harga Jual (priceReal) - Rp" />
          <TextInput
            id="priceRealInput"
            type="number"
            min="0"
            step="100"
            value={data.priceReal}
            onChange={(e) => setData("priceReal", e.target.value)}
            className="mt-1 block w-full"
            required
          />
          <InputError message={errors.priceReal} className="mt-1" />
        </div>

        <div className="mt-4">
          <InputLabel htmlFor="priceWarungInput" value="Harga Distribusi Warung (priceWarung) - Rp" />
          <TextInput
            id="priceWarungInput"
            type="number"
            min="0"
            step="100"
            value={data.priceWarung}
            onChange={(e) => setData("priceWarung", e.target.value)}
            className="mt-1 block w-full"
            required
          />
          <InputError
            message={errors.priceWarung || errors.product || errors.supabase}
            className="mt-1"
          />
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <SecondaryButton
            type="button"
            onClick={onClose}
            disabled={processing}
          >
            Batal
          </SecondaryButton>
          <PrimaryButton disabled={processing}>
            {processing ? "Menyimpan..." : "Simpan Harga"}
          </PrimaryButton>
        </div>
      </form>
    </Modal>
  );
}

export default function Dashboard({
  auth,
  errors,
  flash = {},
  products = [],
  balances = [],
  movements = [],
  supabaseError = null,
}) {
  const [modalState, setModalState] = useState({
    show: false,
    mode: "in",
    productKey: products[0]?.productName ?? "",
  });
  const [editingProduct, setEditingProduct] = useState(null);

  const openActionModal = (
    mode,
    productKey = products[0]?.productName ?? "",
  ) => {
    setModalState({ show: true, mode, productKey });
  };

  const closeActionModal = () => {
    setModalState((prev) => ({ ...prev, show: false }));
  };

  const totalUnit = products.reduce((sum, p) => sum + Number(p.stok ?? 0), 0);
  const lowStockItems = products.filter(
    (p) => Number(p.stok ?? 0) <= LOW_STOCK_THRESHOLD,
  );
  const totalIncome = balances.reduce(
    (sum, b) => sum + Number(b.Income ?? 0),
    0,
  );
  const totalOut = balances.reduce((sum, b) => sum + Number(b.Out ?? 0), 0);

  return (
    <AuthenticatedLayout
      auth={auth}
      errors={errors}
      header={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold leading-tight text-gray-800">
              Dashboard Warehouse Stok
            </h2>
            <p className="text-sm text-gray-500">
              Total stok:{" "}
              <span className="font-semibold text-gray-800">{totalUnit}</span>{" "}
              unit ({products.length} produk)
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <PrimaryButton
              type="button"
              disabled={products.length === 0}
              onClick={() => openActionModal("in")}
            >
              + Barang Masuk / Restock
            </PrimaryButton>
            <DangerButton
              type="button"
              disabled={products.length === 0}
              onClick={() => openActionModal("out")}
            >
              - Barang Keluar / Penjualan
            </DangerButton>
          </div>
        </div>
      }
    >
      <Head title="Dashboard Warehouse" />

      <div className="py-8">
        <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
          {flash?.status && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
              {flash.status}
            </div>
          )}

          {supabaseError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {supabaseError}
            </div>
          )}

          {lowStockItems.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <span className="font-semibold">Peringatan Stok Menipis: </span>
              {lowStockItems
                .map(
                  (item) =>
                    `${getProductMeta(item.productName).label} (${Number(item.stok ?? 0)})`,
                )
                .join(", ")}{" "}
              — batas minimum {LOW_STOCK_THRESHOLD} unit.
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Total Income
              </p>
              <p className="mt-2 text-2xl font-bold text-emerald-700">
                {formatRupiah(totalIncome)}
              </p>
            </div>
            <div className="rounded-xl bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Total Out (Restock)
              </p>
              <p className="mt-2 text-2xl font-bold text-rose-700">
                {formatRupiah(totalOut)}
              </p>
            </div>
            <div className="rounded-xl bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Selisih Balance
              </p>
              <p className="mt-2 text-2xl font-bold text-gray-900">
                {formatRupiah(totalIncome - totalOut)}
              </p>
            </div>
          </div>

          <StockCards
            products={products}
            onQuickAction={openActionModal}
            onEditPrice={setEditingProduct}
          />

          <div className="overflow-hidden rounded-xl bg-white shadow-sm">
            <div className="border-b border-gray-100 px-6 py-4">
              <h3 className="text-base font-semibold text-gray-900">
                Riwayat Pemasukan dan Pengeluaran
              </h3>
            </div>
            {balances.length === 0 ? (
              <p className="px-6 py-8 text-center text-sm text-gray-500">
                Belum ada catatan pada tabel Balance.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    <tr>
                      <th className="px-6 py-3">Tanggal</th>
                      <th className="px-6 py-3">Produk</th>
                      <th className="px-6 py-3">Pengeluaran</th>
                      <th className="px-6 py-3">Pemasukan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {balances.map((row) => (
                      <tr key={row.id}>
                        <td className="whitespace-nowrap px-6 py-3 text-gray-500">
                          {row.Tanggal || "-"}
                        </td>
                        <td className="whitespace-nowrap px-6 py-3 font-medium text-gray-900">
                          {getProductMeta(row.produk).label}
                        </td>
                        <td className="whitespace-nowrap px-6 py-3 font-semibold text-rose-700">
                          {Number(row.Out ?? 0) > 0
                            ? formatRupiah(row.Out)
                            : "-"}
                        </td>
                        <td className="whitespace-nowrap px-6 py-3 font-semibold text-emerald-700">
                          {Number(row.Income ?? 0) > 0
                            ? formatRupiah(row.Income)
                            : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="overflow-hidden rounded-xl bg-white shadow-sm">
            <div className="border-b border-gray-100 px-6 py-4">
              <h3 className="text-base font-semibold text-gray-900">
                Riwayat Mutasi Terakhir
              </h3>
            </div>
            {movements.length === 0 ? (
              <p className="px-6 py-8 text-center text-sm text-gray-500">
                Belum ada catatan transaksi masuk atau keluar.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    <tr>
                      <th className="px-6 py-3">Waktu</th>
                      <th className="px-6 py-3">Produk</th>
                      <th className="px-6 py-3">Tipe</th>
                      <th className="px-6 py-3">Jumlah</th>
                      <th className="px-6 py-3">Stok</th>
                      <th className="px-6 py-3">Catatan</th>
                      <th className="px-6 py-3">Petugas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {movements.map((item) => {
                      const meta = getProductMeta(item.product);
                      const isInbound = item.type === "in";
                      return (
                        <tr key={item.id}>
                          <td className="whitespace-nowrap px-6 py-3 text-gray-500">
                            {new Date(item.created_at).toLocaleString("id-ID", {
                              dateStyle: "short",
                              timeStyle: "short",
                            })}
                          </td>
                          <td className="whitespace-nowrap px-6 py-3 font-medium text-gray-900">
                            {meta.label}
                          </td>
                          <td className="whitespace-nowrap px-6 py-3">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                isInbound
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-rose-100 text-rose-700"
                              }`}
                            >
                              {isInbound ? "Masuk" : "Keluar"}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-6 py-3 font-semibold text-gray-900">
                            {isInbound ? "+" : "-"}
                            {item.quantity} {meta.unit}
                          </td>
                          <td className="whitespace-nowrap px-6 py-3 text-gray-600">
                            {item.stock_before} &rarr; {item.stock_after}
                          </td>
                          <td className="px-6 py-3 text-gray-600">
                            {item.notes || "-"}
                          </td>
                          <td className="whitespace-nowrap px-6 py-3 text-gray-500">
                            {item.user?.name || "-"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      <QuickActionModal
        show={modalState.show}
        initialMode={modalState.mode}
        initialProduct={modalState.productKey}
        products={products}
        onClose={closeActionModal}
      />

      <EditPriceModal
        product={editingProduct}
        onClose={() => setEditingProduct(null)}
      />
    </AuthenticatedLayout>
  );
}
