import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AuthGuard } from "@/components/AuthGuard";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, School, FileText, TrendingUp } from "lucide-react";

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalActivities: 0,
    totalSchools: 0,
    totalTasks: 0,
    activitiesThisMonth: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const [activities, schools, tasks] = await Promise.all([
        supabase.from("activities").select("*", { count: "exact" }).eq("user_id", user.id),
        supabase.from("schools").select("*", { count: "exact" }).eq("user_id", user.id),
        supabase.from("additional_tasks").select("*", { count: "exact" }).eq("user_id", user.id),
      ]);

      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();
      
      const activitiesThisMonth = activities.data?.filter((activity) => {
        const activityDate = new Date(activity.date);
        return activityDate.getMonth() === currentMonth && activityDate.getFullYear() === currentYear;
      }).length || 0;

      setStats({
        totalActivities: activities.count || 0,
        totalSchools: schools.count || 0,
        totalTasks: tasks.count || 0,
        activitiesThisMonth,
      });
    };

    fetchStats();
  }, []);

  const statCards = [
    {
      title: "Total Aktivitas",
      value: stats.totalActivities,
      icon: Activity,
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    {
      title: "Sekolah Dampingan",
      value: stats.totalSchools,
      icon: School,
      color: "text-secondary",
      bgColor: "bg-secondary/10",
    },
    {
      title: "Tugas Tambahan",
      value: stats.totalTasks,
      icon: FileText,
      color: "text-accent",
      bgColor: "bg-accent",
    },
    {
      title: "Aktivitas Bulan Ini",
      value: stats.activitiesThisMonth,
      icon: TrendingUp,
      color: "text-success",
      bgColor: "bg-success/10",
    },
  ];

  return (
    <AuthGuard>
      <Layout>
        <div className="space-y-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Dashboard</h1>
            <p className="text-muted-foreground">
              Selamat datang di Jurnal Pendampingan Pengawas Sekolah
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {statCards.map((stat) => (
              <Card key={stat.title}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                  <div className={`${stat.bgColor} p-2 rounded-lg`}>
                    <stat.icon className={`h-4 w-4 ${stat.color}`} />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stat.value}</div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Informasi</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>• Gunakan menu <strong>Aktivitas</strong> untuk mencatat pendampingan</p>
              <p>• Kelola daftar sekolah dampingan di menu <strong>Sekolah</strong></p>
              <p>• Catat tugas tambahan di menu <strong>Tugas Tambahan</strong></p>
              <p>• Semua data tersimpan dengan aman dan dapat diakses kapan saja</p>
            </CardContent>
          </Card>
        </div>
      </Layout>
    </AuthGuard>
  );
};

export default Dashboard;
