import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AuthGuard } from "@/components/AuthGuard";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Plus, Trash2, Calendar, MapPin, Building2, Image as ImageIcon, Printer } from "lucide-react";

interface Task {
  id: string;
  date: string;
  location: string;
  organizer: string;
  description: string;
  photo_url_1: string | null;
  photo_url_2: string | null;
}

const Tasks = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  const [formData, setFormData] = useState({
    date: "",
    location: "",
    organizer: "",
    description: "",
  });

  const [photos, setPhotos] = useState<{ file1: File | null; file2: File | null }>({
    file1: null,
    file2: null,
  });

  const fetchTasks = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("additional_tasks")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      
      console.log("Fetched tasks:", data);
      if (data && data.length > 0) {
        data.forEach((task, index) => {
          console.log(`Task ${index + 1} - ID: ${task.id}`);
          console.log(`  Photo URL 1: ${task.photo_url_1}`);
          console.log(`  Photo URL 2: ${task.photo_url_2}`);
        });
      }
      
      setTasks(data || []);
    } catch (error) {
      console.error("Error fetching tasks:", error);
      toast.error("Gagal mengambil data tugas");
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const uploadPhoto = async (file: File, index: number): Promise<string | null> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.error("No user found for photo upload");
        return null;
      }

      const fileExt = file.name.split(".").pop();
      const fileName = `${user.id}/${Date.now()}_${index}.${fileExt}`;
      
      console.log("Uploading photo:", fileName);
      
      const { error: uploadError } = await supabase.storage
        .from("photos")
        .upload(fileName, file);

      if (uploadError) {
        console.error("Upload error:", uploadError);
        throw uploadError;
      }

      // Create a signed URL for the private bucket
      const { data: { signedUrl } } = await supabase.storage
        .from("photos")
        .createSignedUrl(fileName, 60 * 60 * 24 * 7); // 7 days expiry

      console.log("Photo uploaded successfully, signed URL:", signedUrl);
      return signedUrl;
    } catch (error) {
      console.error("Error in uploadPhoto:", error);
      throw error;
    }
  };

  // Function to refresh signed URLs
  const refreshSignedUrl = async (signedUrl: string): Promise<string | null> => {
    try {
      // Extract the file path from the signed URL
      const url = new URL(signedUrl);
      const pathname = url.pathname;
      const fileName = pathname.split('/').slice(3).join('/'); // Remove /storage/v1/object/public/photos/
      
      const { data: { signedUrl: newSignedUrl } } = await supabase.storage
        .from("photos")
        .createSignedUrl(fileName, 60 * 60 * 24 * 7); // 7 days expiry
      
      return newSignedUrl;
    } catch (error) {
      console.error("Error refreshing signed URL:", error);
      return null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setUploading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("User not found");

      let photo_url_1 = null;
      let photo_url_2 = null;

      if (photos.file1) {
        photo_url_1 = await uploadPhoto(photos.file1, 1);
        console.log("Photo 1 URL:", photo_url_1);
      }
      if (photos.file2) {
        photo_url_2 = await uploadPhoto(photos.file2, 2);
        console.log("Photo 2 URL:", photo_url_2);
      }

      console.log("Submitting task with photo URLs:", { photo_url_1, photo_url_2 });

      const { error } = await supabase.from("additional_tasks").insert({
        ...formData,
        user_id: user.id,
        photo_url_1,
        photo_url_2,
      });

      if (error) throw error;

      toast.success("Tugas tambahan berhasil ditambahkan!");
      setOpen(false);
      setFormData({ date: "", location: "", organizer: "", description: "" });
      setPhotos({ file1: null, file2: null });
      fetchTasks();
    } catch (error: any) {
      toast.error(error.message || "Gagal menambahkan tugas");
    } finally {
      setLoading(false);
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Yakin ingin menghapus tugas ini?")) return;

    try {
      const { error } = await supabase.from("additional_tasks").delete().eq("id", id);
      if (error) throw error;

      toast.success("Tugas berhasil dihapus!");
      fetchTasks();
    } catch (error: any) {
      toast.error(error.message || "Gagal menghapus tugas");
    }
  };

  const handlePrint = (task: Task) => {
    const printWindow = window.open('', '_blank', 'width=800,height=600');
    if (!printWindow) {
      toast.error("Gagal membuka jendela cetak");
      return;
    }

    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Cetak Tugas - ${task.organizer}</title>
          <style>
            @media print {
              body { margin: 0; padding: 20px; font-family: Arial, sans-serif; }
              .print-page { page-break-inside: avoid; }
              .print-header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 10px; }
              .print-title { font-size: 24px; font-weight: bold; margin: 0; }
              .print-subtitle { font-size: 14px; color: #666; margin: 5px 0; }
              .task-info { margin-bottom: 20px; }
              .info-row { display: flex; margin-bottom: 10px; }
              .info-label { font-weight: bold; width: 120px; }
              .info-value { flex: 1; }
              .description { margin: 20px 0; padding: 15px; background: #f5f5f5; border-radius: 5px; }
              .photos { display: flex; gap: 20px; margin-top: 20px; }
              .photo-container { flex: 1; text-align: center; }
              .photo { max-width: 100%; max-height: 300px; border: 1px solid #ddd; border-radius: 5px; }
              .no-photo { width: 100%; height: 200px; background: #f0f0f0; display: flex; align-items: center; justify-content: center; color: #999; border: 1px dashed #ccc; }
              .print-footer { margin-top: 30px; text-align: right; font-size: 12px; color: #666; }
            }
            @page { margin: 20mm; }
          </style>
        </head>
        <body>
          <div class="print-page">
            <div class="print-header">
              <h1 class="print-title">TUGAS TAMBAHAN</h1>
              <p class="print-subtitle">Dokumen ini dicetak pada ${new Date().toLocaleString('id-ID')}</p>
            </div>
            
            <div class="task-info">
              <div class="info-row">
                <div class="info-label">Tanggal:</div>
                <div class="info-value">${new Date(task.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
              </div>
              <div class="info-row">
                <div class="info-label">Tempat:</div>
                <div class="info-value">${task.location}</div>
              </div>
              <div class="info-row">
                <div class="info-label">Penyelenggara:</div>
                <div class="info-value">${task.organizer}</div>
              </div>
            </div>
            
            <div class="description">
              <div class="info-label">Deskripsi Kegiatan:</div>
              <div style="margin-top: 10px;">${task.description}</div>
            </div>
            
            <div class="photos">
              <div class="photo-container">
                <div class="info-label">Foto 1:</div>
                ${task.photo_url_1 ? 
                  `<img src="${task.photo_url_1}" alt="Foto 1" class="photo" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
                  <div class="no-photo" style="display: none;">Foto tidak tersedia</div>` : 
                  '<div class="no-photo">Tidak ada foto</div>'}
              </div>
              <div class="photo-container">
                <div class="info-label">Foto 2:</div>
                ${task.photo_url_2 ? 
                  `<img src="${task.photo_url_2}" alt="Foto 2" class="photo" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
                  <div class="no-photo" style="display: none;">Foto tidak tersedia</div>` : 
                  '<div class="no-photo">Tidak ada foto</div>'}
              </div>
            </div>
            
            <div class="print-footer">
              <p>Dicetak melalui Sistem E-Kinerja Pengawas</p>
            </div>
          </div>
          
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() {
                window.close();
              }, 1000);
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
  };

  return (
    <AuthGuard>
      <Layout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Tugas Tambahan</h1>
              <p className="text-muted-foreground mt-1">
                Catat tugas tambahan dan kegiatan lainnya
              </p>
            </div>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  Tambah Tugas
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Tambah Tugas Tambahan</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="date">Tanggal</Label>
                      <Input
                        id="date"
                        type="date"
                        value={formData.date}
                        onChange={(e) =>
                          setFormData({ ...formData, date: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="location">Tempat Kegiatan</Label>
                      <Input
                        id="location"
                        placeholder="Lokasi kegiatan"
                        value={formData.location}
                        onChange={(e) =>
                          setFormData({ ...formData, location: e.target.value })
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="organizer">Penyelenggara</Label>
                    <Input
                      id="organizer"
                      placeholder="Nama penyelenggara"
                      value={formData.organizer}
                      onChange={(e) =>
                        setFormData({ ...formData, organizer: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Deskripsi/Hasil Kegiatan</Label>
                    <Textarea
                      id="description"
                      placeholder="Tuliskan deskripsi atau hasil kegiatan..."
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({ ...formData, description: e.target.value })
                      }
                      rows={4}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Upload Foto (Maksimal 2 foto)</Label>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="photo1" className="text-sm text-muted-foreground">
                          Foto 1
                        </Label>
                        <Input
                          id="photo1"
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setPhotos({ ...photos, file1: file });
                            }
                          }}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="photo2" className="text-sm text-muted-foreground">
                          Foto 2
                        </Label>
                        <Input
                          id="photo2"
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setPhotos({ ...photos, file2: file });
                            }
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2 justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setOpen(false)}
                    >
                      Batal
                    </Button>
                    <Button type="submit" disabled={loading}>
                      {uploading ? "Mengupload..." : loading ? "Menyimpan..." : "Simpan"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {tasks.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <p className="text-muted-foreground text-center">
                  Belum ada tugas tambahan. Klik tombol "Tambah Tugas" untuk memulai.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {tasks.map((task) => (
                <Card key={task.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-xl">{task.organizer}</CardTitle>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handlePrint(task)}
                          title="Cetak tugas"
                          className="print-button"
                        >
                          <Printer className="w-4 h-4 text-blue-600" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(task.id)}
                          title="Hapus tugas"
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {new Date(task.date).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </div>
                      <div className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {task.location}
                      </div>
                      <div className="flex items-center gap-1">
                        <Building2 className="w-4 h-4" />
                        {task.organizer}
                      </div>
                    </div>
                    <p className="text-sm text-foreground">{task.description}</p>
                    
                    {(task.photo_url_1 || task.photo_url_2) && (
                      <div className="grid grid-cols-2 gap-4 pt-2">
                        {task.photo_url_1 && (
                          <div className="relative aspect-video rounded-lg overflow-hidden bg-muted border">
                            <img
                              src={task.photo_url_1}
                              alt="Foto kegiatan 1"
                              className="object-cover w-full h-full"
                              onLoad={() => console.log("Photo 1 loaded successfully:", task.photo_url_1)}
                              onError={async (e) => {
                                console.error("Failed to load photo 1:", task.photo_url_1);
                                // Try to refresh the signed URL
                                const newUrl = await refreshSignedUrl(task.photo_url_1);
                                if (newUrl) {
                                  e.currentTarget.src = newUrl;
                                } else {
                                  e.currentTarget.style.display = 'none';
                                  // Show a placeholder
                                  const placeholder = document.createElement('div');
                                  placeholder.className = 'w-full h-full bg-gray-200 flex items-center justify-center text-gray-500 text-sm';
                                  placeholder.textContent = 'Foto tidak tersedia';
                                  e.currentTarget.parentNode?.appendChild(placeholder);
                                }
                              }}
                            />
                          </div>
                        )}
                        {task.photo_url_2 && (
                          <div className="relative aspect-video rounded-lg overflow-hidden bg-muted border">
                            <img
                              src={task.photo_url_2}
                              alt="Foto kegiatan 2"
                              className="object-cover w-full h-full"
                              onLoad={() => console.log("Photo 2 loaded successfully:", task.photo_url_2)}
                              onError={async (e) => {
                                console.error("Failed to load photo 2:", task.photo_url_2);
                                // Try to refresh the signed URL
                                const newUrl = await refreshSignedUrl(task.photo_url_2);
                                if (newUrl) {
                                  e.currentTarget.src = newUrl;
                                } else {
                                  e.currentTarget.style.display = 'none';
                                  // Show a placeholder
                                  const placeholder = document.createElement('div');
                                  placeholder.className = 'w-full h-full bg-gray-200 flex items-center justify-center text-gray-500 text-sm';
                                  placeholder.textContent = 'Foto tidak tersedia';
                                  e.currentTarget.parentNode?.appendChild(placeholder);
                                }
                              }}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </Layout>
    </AuthGuard>
  );
};

export default Tasks;
