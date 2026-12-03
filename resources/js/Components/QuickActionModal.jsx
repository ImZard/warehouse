import { useEffect, useState } from 'react';
import DangerButton from '@/Components/DangerButton';
import InputLabel from '@/Components/InputLabel';
import Modal from '@/Components/Modal';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import TextInput from '@/Components/TextInput';
import { PRODUCTS } from '@/Components/StockCards';

export default function QuickActionModal({
    show,
    initialMode = 'in',
    initialProduct = 'gas',
    stok = {},
    onClose,
}) {
    const [mode, setMode] = useState(initialMode);
    const [productKey, setProductKey] = useState(initialProduct);
    const [quantity, setQuantity] = useState('1');
    const [notes, setNotes] = useState('');
    const [notice, setNotice] = useState('');

    useEffect(() => {
        if (show) {
            setMode(initialMode);
            setProductKey(initialProduct);
            setQuantity('1');
            setNotes('');
            setNotice('');
        }
    }, [show, initialMode, initialProduct]);

    const currentProduct = PRODUCTS.find((p) => p.key === productKey) ?? PRODUCTS[0];
    const currentStock = Number(stok[productKey] ?? 0);
    const qtyNumber = Math.max(0, parseInt(quantity || '0', 10) || 0);
    const projectedStock = mode === 'in' ? currentStock + qtyNumber : currentStock - qtyNumber;
    const isInsufficient = mode === 'out' && qtyNumber > currentStock;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (qtyNumber <= 0 || isInsufficient) {
            return;
        }
        // Phase 3 UI only; backend mutation endpoint is wired in Phase 4.
        setNotice('Preview UI siap. Penyimpanan transaksi ke Supabase akan diaktifkan pada Fase 4.');
    };

    return (
        <Modal show={show} maxWidth="md" onClose={onClose}>
            <form onSubmit={handleSubmit} className="p-6">
                <h2 className="text-lg font-semibold text-gray-900">
                    {mode === 'in' ? 'Barang Masuk (Restock)' : 'Barang Keluar (Penjualan)'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                    Pilih jenis barang dan masukkan jumlah unit transaksi.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-gray-100 p-1">
                    <button
                        type="button"
                        onClick={() => {
                            setMode('in');
                            setNotice('');
                        }}
                        className={`rounded-md py-2 text-sm font-medium transition ${
                            mode === 'in'
                                ? 'bg-white text-emerald-700 shadow-sm'
                                : 'text-gray-600 hover:text-gray-900'
                        }`}
                    >
                        Barang Masuk
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setMode('out');
                            setNotice('');
                        }}
                        className={`rounded-md py-2 text-sm font-medium transition ${
                            mode === 'out'
                                ? 'bg-white text-rose-700 shadow-sm'
                                : 'text-gray-600 hover:text-gray-900'
                        }`}
                    >
                        Barang Keluar
                    </button>
                </div>

                <div className="mt-4">
                    <InputLabel htmlFor="productKey" value="Produk" />
                    <select
                        id="productKey"
                        value={productKey}
                        onChange={(e) => {
                            setProductKey(e.target.value);
                            setNotice('');
                        }}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                    >
                        {PRODUCTS.map((product) => (
                            <option key={product.key} value={product.key}>
                                {product.label} (Stok: {Number(stok[product.key] ?? 0)} {product.unit})
                            </option>
                        ))}
                    </select>
                </div>

                <div className="mt-4">
                    <InputLabel htmlFor="quantity" value={`Jumlah (${currentProduct.unit})`} />
                    <TextInput
                        id="quantity"
                        type="number"
                        min="1"
                        value={quantity}
                        onChange={(e) => {
                            setQuantity(e.target.value);
                            setNotice('');
                        }}
                        className="mt-1 block w-full"
                        required
                    />
                </div>

                <div className="mt-4">
                    <InputLabel htmlFor="notes" value="Catatan (Opsional)" />
                    <TextInput
                        id="notes"
                        type="text"
                        placeholder="Contoh: Kulakan agen / Pembeli warung"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="mt-1 block w-full"
                    />
                </div>

                <div className="mt-4 rounded-lg bg-gray-50 p-3 text-sm">
                    <div className="flex justify-between text-gray-600">
                        <span>Stok Saat Ini</span>
                        <span className="font-medium text-gray-900">
                            {currentStock} {currentProduct.unit}
                        </span>
                    </div>
                    <div className="mt-1 flex justify-between">
                        <span className="text-gray-600">Perkiraan Stok Akhir</span>
                        <span className={`font-semibold ${isInsufficient ? 'text-red-600' : 'text-gray-900'}`}>
                            {projectedStock} {currentProduct.unit}
                        </span>
                    </div>
                    {isInsufficient && (
                        <p className="mt-2 text-xs font-medium text-red-600">
                            Stok tidak mencukupi untuk pengeluaran sejumlah {qtyNumber} {currentProduct.unit}.
                        </p>
                    )}
                </div>

                {notice && (
                    <div className="mt-3 rounded-md bg-blue-50 p-3 text-xs text-blue-700">
                        {notice}
                    </div>
                )}

                <div className="mt-6 flex justify-end gap-3">
                    <SecondaryButton type="button" onClick={onClose}>
                        Batal
                    </SecondaryButton>
                    {mode === 'in' ? (
                        <PrimaryButton disabled={qtyNumber <= 0}>Simpan Masuk</PrimaryButton>
                    ) : (
                        <DangerButton disabled={qtyNumber <= 0 || isInsufficient}>Simpan Keluar</DangerButton>
                    )}
                </div>
            </form>
        </Modal>
    );
}
