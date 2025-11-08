import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AuthGuard } from "@/components/AuthGuard";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Plus, Trash2, Calendar, School as SchoolIcon, Printer, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Activity {
  id: string;
  category: string;
  activity_name: string;
  school_id: string;
  date: string;
  notes: string;
  accompaniment_type: string | null;
  duration_hours: number | null;
  schools?: { name: string };
}

interface School {
  id: string;
  name: string;
}

const Activities = () => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    category: "",
    activity_name: "",
    school_id: "",
    date: "",
    notes: "",
    accompaniment_type: "",
    duration_hours: "",
  });

  const fetchData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const [activitiesRes, schoolsRes] = await Promise.all([
      supabase
        .from("activities")
        .select("*, schools(name)")
        .eq("user_id", user.id)
        .order("date", { ascending: false }),
      supabase
        .from("schools")
        .select("id, name")
        .eq("user_id", user.id)
        .order("name"),
    ]);

    if (activitiesRes.data) setActivities(activitiesRes.data);
    if (schoolsRes.data) setSchools(schoolsRes.data);
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Photo upload functions - temporarily disabled
  /*
  const uploadPhoto = async (file: File, index: number): Promise<string | null> => {
    try {
      console.log(`Starting photo upload ${index}...`, file);
      
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.error("No user found for photo upload");
        return null;
      }

      const fileExt = file.name.split(".").pop();
      const fileName = `${user.id}/${Date.now()}_${index}.${fileExt}`;
      
      console.log("Uploading photo:", fileName);
      
      console.log("Checking bucket access...");
      const { data: buckets } = await supabase.storage.listBuckets();
      console.log("Available buckets:", buckets?.map(b => b.id));
      
      const { error: uploadError } = await supabase.storage
        .from("photos")
        .upload(fileName, file);

      if (uploadError) {
        console.error("Upload error:", uploadError);
        console.error("Upload error details:", uploadError.message);
        throw uploadError;
      }

      console.log("File uploaded successfully, creating signed URL...");
      
      // Create a signed URL for the private bucket
      const { data, error: signedUrlError } = await supabase.storage
        .from("photos")
        .createSignedUrl(fileName, 60 * 60 * 24 * 7); // 7 days expiry

      if (signedUrlError) {
        console.error("Signed URL error:", signedUrlError);
        throw signedUrlError;
      }

      if (!data || !data.signedUrl) {
        throw new Error("Failed to create a signed URL for the photo.");
      }

      console.log("Photo uploaded successfully, signed URL:", data.signedUrl);
      return data.signedUrl;
    } catch (error) {
      console.error("Error in uploadPhoto:", error);
      throw error;
    }
  };
  */


 
  const handlePrint = (activity: Activity) => {
    const printWindow = window.open('', '_blank', 'width=800,height=600');
    if (!printWindow) return;

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Cetak Aktivitas - ${activity.activity_name}</title>
        <style>
          body { 
            font-family: Arial, sans-serif; 
            margin: 20px;
            font-size: 12pt;
            line-height: 1.5;
          }
          .print-page { 
            page-break-after: always;
            page-break-inside: avoid;
          }
          .header { 
            text-align: center; 
            margin-bottom: 20px;
            border-bottom: 2px solid #000;
            padding-bottom: 10px;
          }
          .activity-details { 
            margin-bottom: 20px;
          }
          .detail-row { 
            margin-bottom: 10px;
            display: flex;
          }
          .detail-label { 
            font-weight: bold;
            width: 120px;
          }
          .detail-value { 
            flex: 1;
          }
          .notes { 
            margin: 20px 0;
            padding: 15px;
            border: 1px solid #000;
            background: #f9f9f9;
          }
          .footer {
            margin-top: 30px;
            text-align: right;
            font-style: italic;
          }
          @media print {
            body { margin: 0; }
            .print-page { page-break-inside: avoid; }
          }
        </style>
      </head>
      <body>
        <div class="print-page">
          <div class="header">
            <h1>DETAIL AKTIVITAS PENDAMPINGAN</h1>
            <p>Sistem E-Kinerja Pengawas</p>
          </div>
          
          <div class="activity-details">
            <div class="detail-row">
              <div class="detail-label">Nama Aktivitas:</div>
              <div class="detail-value">${activity.activity_name}</div>
            </div>
            <div class="detail-row">
              <div class="detail-label">Kategori:</div>
              <div class="detail-value">${activity.category}</div>
            </div>
            <div class="detail-row">
              <div class="detail-label">Tanggal:</div>
              <div class="detail-value">${new Date(activity.date).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
            </div>
            ${activity.schools ? `<div class="detail-row">
              <div class="detail-label">Sekolah:</div>
              <div class="detail-value">${activity.schools.name}</div>
            </div>` : ''}
            ${activity.accompaniment_type ? `<div class="detail-row">
              <div class="detail-label">Tipe:</div>
              <div class="detail-value">${activity.accompaniment_type}</div>
            </div>` : ''}
            ${activity.duration_hours ? `<div class="detail-row">
              <div class="detail-label">Durasi:</div>
              <div class="detail-value">${activity.duration_hours} jam</div>
            </div>` : ''}
          </div>
          
          ${activity.notes ? `<div class="notes">
            <strong>Catatan/Hasil:</strong><br>
            ${activity.notes.replace(/\n/g, '<br>')}
          </div>` : ''}
          
          <div class="footer">
            <p>Dicetak pada: ${new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
            <p>pukul ${new Date().toLocaleTimeString('id-ID')}</p>
          </div>
        </div>
      </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
    
    printWindow.onload = () => {
      printWindow.print();
      setTimeout(() => {
        printWindow.close();
      }, 1000);
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      console.log("Starting form submission...");
      console.log("Form data:", formData);

      const { data: { user } } = await supabase.auth.getUser();
      console.log("Current user:", user);
      if (!user) throw new Error("User not found");

      // Remove photo upload logic completely
      const photo_url_1 = null;
      const photo_url_2 = null;

      console.log("Preparing to insert activity data...");
      const activityData = {
        category: formData.category,
        activity_name: formData.activity_name,
        school_id: formData.school_id,
        date: formData.date,
        notes: formData.notes,
        accompaniment_type: formData.accompaniment_type,
        duration_hours: formData.duration_hours ? parseFloat(formData.duration_hours) : null,
        user_id: user.id,
      };
      console.log("Activity data to insert:", activityData);

      const { error } = await supabase.from("activities").insert(activityData);

      if (error) {
        console.error("Database insert error:", error);
        throw error;
      }

      console.log("Activity inserted successfully!");
      toast.success("Aktivitas berhasil ditambahkan!");
      setOpen(false);
      setFormData({
        category: "",
        activity_name: "",
        school_id: "",
        date: "",
        notes: "",
        accompaniment_type: "",
        duration_hours: "",
      });
      fetchData();
    } catch (error: any) {
      console.error("Form submission error:", error);
      console.error("Error details:", error.message, error.stack);
      toast.error(error.message || "Gagal menambahkan aktivitas");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Yakin ingin menghapus aktivitas ini?")) return;

    try {
      const { error } = await supabase.from("activities").delete().eq("id", id);
      if (error) throw error;

      toast.success("Aktivitas berhasil dihapus!");
      fetchData();
    } catch (error: any) {
      toast.error(error.message || "Gagal menghapus aktivitas");
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "Perencanaan":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
      case "Pelaksanaan":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "Pelaporan":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
    }
  };

  return (
    <AuthGuard>
      <Layout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Aktivitas Pendampingan</h1>
              <p className="text-muted-foreground mt-1">
                Kelola aktivitas pendampingan sekolah
              </p>
            </div>
            <div className="flex gap-2">
              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Tambah Aktivitas
                  </Button>
                </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Tambah Aktivitas Baru</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="category">Kategori</Label>
                      <Select
                        value={formData.category}
                        onValueChange={(value) =>
                          setFormData({ ...formData, category: value })
                        }
                        required
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih kategori" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Perencanaan">Perencanaan</SelectItem>
                          <SelectItem value="Pelaksanaan">Pelaksanaan</SelectItem>
                          <SelectItem value="Pelaporan">Pelaporan</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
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
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="activity_name">Nama Aktivitas</Label>
                    <Input
                      id="activity_name"
                      placeholder="Contoh: Pendampingan Penyusunan Program Sekolah"
                      value={formData.activity_name}
                      onChange={(e) =>
                        setFormData({ ...formData, activity_name: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="school_id">Sekolah</Label>
                    <Select
                      value={formData.school_id}
                      onValueChange={(value) =>
                        setFormData({ ...formData, school_id: value })
                      }
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih sekolah" />
                      </SelectTrigger>
                      <SelectContent>
                        {schools.map((school) => (
                          <SelectItem key={school.id} value={school.id}>
                            {school.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="accompaniment_type">Tipe Pendampingan</Label>
                      <Select
                        value={formData.accompaniment_type}
                        onValueChange={(value) =>
                          setFormData({ ...formData, accompaniment_type: value })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih tipe" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Individu">Individu</SelectItem>
                          <SelectItem value="Kelompok">Kelompok</SelectItem>
                          <SelectItem value="Bimlat">Bimlat</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="duration_hours">Durasi (Jam)</Label>
                      <Input
                        id="duration_hours"
                        type="number"
                        step="0.5"
                        placeholder="2.5"
                        value={formData.duration_hours}
                        onChange={(e) =>
                          setFormData({ ...formData, duration_hours: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">Catatan/Hasil</Label>
                    <Textarea
                      id="notes"
                      placeholder="Tuliskan hasil observasi, rekomendasi, atau catatan penting..."
                      value={formData.notes}
                      onChange={(e) =>
                        setFormData({ ...formData, notes: e.target.value })
                      }
                      rows={4}
                    />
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
                      {loading ? "Menyimpan..." : "Simpan"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {activities.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-muted-foreground text-center">
                Belum ada aktivitas. Klik tombol "Tambah Aktivitas" untuk memulai.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {activities.map((activity) => (
              <Card key={activity.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge className={getCategoryColor(activity.category)}>
                          {activity.category}
                        </Badge>
                        {activity.accompaniment_type && (
                          <Badge variant="outline">{activity.accompaniment_type}</Badge>
                        )}
                      </div>
                      <CardTitle className="text-xl">{activity.activity_name}</CardTitle>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handlePrint(activity)}
                        title="Cetak aktivitas"
                        className="print-button"
                      >
                        <Printer className="w-4 h-4 text-blue-600" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(activity.id)}
                        title="Hapus aktivitas"
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {new Date(activity.date).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </div>
                    {activity.schools && (
                      <div className="flex items-center gap-1">
                        <SchoolIcon className="w-4 h-4" />
                        {activity.schools.name}
                      </div>
                    )}
                    {activity.duration_hours && (
                      <div>Durasi: {activity.duration_hours} jam</div>
                    )}
                  </div>
                  {activity.notes && (
                    <p className="text-sm text-foreground mt-2">{activity.notes}</p>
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

export default Activities;
