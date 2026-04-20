# Dokumentasi: ShoppingListScreen.jsx

File `ShoppingListScreen.jsx` adalah layar antarmuka pada aplikasi mobile WMS yang bertugas untuk menangani proses pengambilan material (picking) berdasarkan dokumen Work Order (WO) menggunakan sistem *Shopping List* dengan bantuan instruksi suara (Voice Picking) dan WebSocket untuk pembaruan secara *real-time*.

## 1. State Management (Variabel Penyimpanan Sementara)
Layar ini dikelola oleh beberapa state utama:
- `step`: Mengatur mode tampilan saat ini (`'select'` untuk memilih WO atau `'list'` untuk menampilkan daftar produk).
- `workOrders` & `selectedWorkOrder`: Menyimpan daftar WO yang *pending* dan ID dari WO yang sedang dipilih.
- `products`: Menyimpan detail produk/kanban yang berada di dalam `selectedWorkOrder`.
- `modalVisible`, `finishedModalVisible`, `errorModalVisible`: Digunakan untuk mengatur pop-up instruksi pengambilan material, modal sukses, dan modal peringatan error jika rak yang dituju salah.
- `wsData` & `socketRef`: Menangani komunikasi WebSocket untuk membaca instruksi real-time dari server.

---

## 2. Alur Kerja (Workflow) & Logika Utama

### A. Tahap 1: Inisialisasi & Fetch Data (`fetchWorkOrders`)
Saat komponen di-mount pertama kali (`useEffect`), fungsi `fetchWorkOrders` dipanggil untuk mengambil daftar Work Order dengan status *Pending* menggunakan `workOrderService.getPending()`. Jika berhasil, daftar ini akan masuk ke `<Picker>` (Dropdown) untuk dipilih.

### B. Tahap 2: Pemilihan Work Order (`handleSelectWorkOrder`)
Saat pengguna memilih sebuah Work Order:
1. Meminta detail dari backend menggunakan `workOrderService.getDetail(code)`.
2. Menyimpan daftar `work_order_products` (Produk dan Kanban) ke state layar.
3. **Membuka koneksi WebSocket**: Mengambil URL Websocket yang tersimpan di `SecureStore`, menghubungkan ke server, dan men-*subscribe* *topic* berdasarkan kode dokumen WO tersebut. Server WebSocket akan mengirimkan *event* setiap kali ada aktivitas *picking* (pengambilan).

### C. Tahap 3: Memulai Shopping List (`handleStart`)
Setelah WO dipilih, pengguna harus menekan tombol **"Start Shopping List"**. 
Hal ini akan memanggil `workOrderService.startShopingList()` yang memberi tahu *backend* bahwa proses pengambilan material via shopping list dimulai. Status dokumen di sisi server biasanya akan berubah menjdi *In Progress*.

### D. Tahap 4: Proses Pengambilan (WebSocket & Voice Action)
Ketika operator mulai mengambil barang dan men-scan palet/rak, backend meneruskan pembaruan via layar secara nirkabel (*wireless*) menggunakan event onmessage pada WebSocket (`wsData`):
1. **Instruksi Pengambilan:** 
   Jika pesan normal masuk, modal instruksi (`modalVisible`) akan muncul menampilkan apa produknya, kanban-nya, serta kuantitasnya.
2. **Text-To-Speech (Instruksi Suara):** 
   Sistem akan menggunakan modul `expo-speech` untuk berbicara secara otomatis (*"Ambil Material X di Rak Y"*). Fungsi deteksi perubahan `lastVoicedKanbanId` mencegah sistem mengulang suara yang sama berulang kali.
3. **Penanganan Error:** 
   Jika server mengirimkan payload berstatus `"failed"` (misal salah scan rak), layar dikondisikan untuk memunculkan `errorModalVisible`.
4. **Tahap Selesai (`"finished"`):**
   Apabila proses pengambilan untuk satu WO telah utuh, server mengirimkan status `"finished"`. Aplikasi secara otomatis menggunakan suara untuk memberitahu *"Proses Telah Selesai"*, menampilkan Modal Keberhasilan (`finishedModalVisible`), lalu menerapkan mekanisme penundaan (*countdown*) 3 detik sebelum me-reset semua menu ke *Tahap 1*.

### E. Tahap 5: Refresh Data (`onRefresh`)
Terdapat tombol refresh spesifik atau proses Pull-To-Refresh dari ScrollView. Fungsinya adalah memusnahkan (*destroy*) status state koneksi WebSocket (`socketRef.current.close()`), mereset formulir UI, lalu memuat ulang daftar WO terbaru dari internet.

---

## 3. Komponen Visual / UI
* **MainLayout**: Pembungkus struktur layar utama dengan navigasi standar aplikasi.
* **ScrollView & RefreshControl**: Layar responsif yang bisa digeser dan disegarkan (pull-down).
* **Picker**: Dropdown utama untuk pemilihan WO.
* **Card & Text**: Elemen presentasi untuk menampilkan detail *work_order_products* (daftar produk dan kuantitas Kanban yang harus dicapai).
* **Modal**: Ada 3 jenis Modal (Proses Pick yang memuat activity indicator, Alert Sukses dengan *timer countdown*, dan Alert Error salah ambil material).

## Kesimpulan Logika
Secara singkat, layar ini adalah "klien pendengar" (*listener client*) yang bersifat pasif namun responsif. Alih-alih pengguna secara manual mengeklik "selesai" di setiap item, websocket di belakang layarlah yang membimbing aplikasi untuk secara reaktif mengawasi status pengambilan dan membaca instruksi langkah-demi-langkah lewat antarmuka grafis dan audio (Text-to-Speech) sampai WO selesai dilakukan oleh pekerja gudang.
