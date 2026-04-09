"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Card,
  Metric,
  Text,
  BarChart,
  DonutChart,
  AreaChart,
  Title,
  Flex,
  Badge,
  List,
  ListItem,
} from "@tremor/react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ListTodo,
  Zap,
  Users,
  CalendarClock,
  CalendarCheck2,
} from "lucide-react";
import { CardSkeleton, PageLoading } from "@/components/ui/Loading";
import { getTaskStatusLabel, getPriorityLabel, formatRelative } from "@/lib/utils";
import { DashboardSummary } from "@/types";

export function DashboardContent() {
  const { data, isLoading, error } = useQuery<DashboardSummary>({
    queryKey: ["dashboard-summary"],
    queryFn: async () => {
      const res = await fetch("/api/tasks/dashboard/summary");
      if (!res.ok) throw new Error("Dashboard verisi yüklenemedi");
      return res.json();
    },
    refetchInterval: 60000,
  });

  if (isLoading) return <PageLoading message="Dashboard yükleniyor..." />;
  if (error || !data) {
    return (
      <div className="alert alert-error">
        <AlertTriangle className="w-5 h-5" />
        <span>Dashboard verisi yüklenirken hata oluştu.</span>
      </div>
    );
  }

  const kpis = [
    {
      label: "Açık Görevler",
      value: data.totalOpenTasks,
      icon: ListTodo,
      color: "text-info",
      bg: "bg-info/10",
    },
    {
      label: "Onay Bekleyen",
      value: data.pendingApprovalTasks,
      icon: Clock,
      color: "text-warning",
      bg: "bg-warning/10",
    },
    {
      label: "Gecikmiş",
      value: data.overdueTasks,
      icon: AlertTriangle,
      color: "text-error",
      bg: "bg-error/10",
    },
    {
      label: "Kritik",
      value: data.criticalTasks,
      icon: Zap,
      color: "text-error",
      bg: "bg-error/10",
    },
    {
      label: "Tamamlanan",
      value: data.totalCompletedTasks,
      icon: CheckCircle2,
      color: "text-success",
      bg: "bg-success/10",
    },
    {
      label: "Bugün Başlıyor",
      value: data.todayStartingTasks,
      icon: CalendarClock,
      color: "text-info",
      bg: "bg-info/10",
    },
    {
      label: "Bu Hafta Bitecek",
      value: data.thisWeekDueTasks,
      icon: CalendarCheck2,
      color: "text-primary",
      bg: "bg-primary/10",
    },
    {
      label: "Personel Sayısı",
      value: data.tasksByEmployee.length,
      icon: Users,
      color: "text-secondary",
      bg: "bg-secondary/10",
    },
  ];

  const statusChartData = data.tasksByStatus.map((s) => ({
    name: getTaskStatusLabel(s.status),
    value: s.count,
  }));

  const priorityChartData = data.tasksByPriority.map((p) => ({
    name: getPriorityLabel(p.priority),
    "Görev Sayısı": p.count,
  }));

  const employeeChartData = data.tasksByEmployee.map((e) => ({
    name: e.employee.full_name,
    "Görev Sayısı": e.count,
  }));

  const trendData = data.weeklyCompletedTrend.map((w) => ({
    Hafta: w.date,
    Tamamlanan: w.count,
  }));

  const statusColors: string[] = [
    "yellow",
    "blue",
    "purple",
    "green",
    "red",
    "gray",
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-base-content">Dashboard</h2>
        <p className="text-sm text-base-content/60 mt-1">
          Personel görev durumuna genel bakış
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="card bg-base-100 border border-base-300 hover:shadow-md transition-shadow"
          >
            <div className="card-body p-4">
              <div className="flex items-start justify-between">
                <div className={`p-2 rounded-lg ${kpi.bg}`}>
                  <kpi.icon className={`w-5 h-5 ${kpi.color}`} />
                </div>
              </div>
              <div className="mt-2">
                <p className="text-3xl font-bold text-base-content">
                  {kpi.value}
                </p>
                <p className="text-sm text-base-content/60 mt-0.5">{kpi.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Status Distribution */}
        <div className="card bg-base-100 border border-base-300">
          <div className="card-body">
            <h3 className="font-semibold text-base-content mb-4">
              Duruma Göre Görev Dağılımı
            </h3>
            {statusChartData.length > 0 ? (
              <DonutChart
                data={statusChartData}
                category="value"
                index="name"
                colors={statusColors as never}
                valueFormatter={(v) => `${v} görev`}
                className="h-48"
              />
            ) : (
              <div className="h-48 flex items-center justify-center text-base-content/40">
                Veri bulunamadı
              </div>
            )}
          </div>
        </div>

        {/* Employee Distribution */}
        <div className="card bg-base-100 border border-base-300">
          <div className="card-body">
            <h3 className="font-semibold text-base-content mb-4">
              Personele Göre Açık Görevler
            </h3>
            {employeeChartData.length > 0 ? (
              <BarChart
                data={employeeChartData}
                index="name"
                categories={["Görev Sayısı"]}
                colors={["blue"]}
                valueFormatter={(v) => `${v} görev`}
                className="h-48"
                showLegend={false}
              />
            ) : (
              <div className="h-48 flex items-center justify-center text-base-content/40">
                Veri bulunamadı
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Weekly Trend */}
        <div className="card bg-base-100 border border-base-300">
          <div className="card-body">
            <h3 className="font-semibold text-base-content mb-4">
              Haftalık Tamamlanan Görev Trendi
            </h3>
            <AreaChart
              data={trendData}
              index="Hafta"
              categories={["Tamamlanan"]}
              colors={["green"]}
              valueFormatter={(v) => `${v} görev`}
              className="h-48"
              showLegend={false}
            />
          </div>
        </div>

        {/* Priority Distribution */}
        <div className="card bg-base-100 border border-base-300">
          <div className="card-body">
            <h3 className="font-semibold text-base-content mb-4">
              Önceliğe Göre Açık Görevler
            </h3>
            {priorityChartData.length > 0 ? (
              <BarChart
                data={priorityChartData}
                index="name"
                categories={["Görev Sayısı"]}
                colors={["red"]}
                valueFormatter={(v) => `${v} görev`}
                className="h-48"
                showLegend={false}
              />
            ) : (
              <div className="h-48 flex items-center justify-center text-base-content/40">
                Veri bulunamadı
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activities */}
      <div className="card bg-base-100 border border-base-300">
        <div className="card-body">
          <h3 className="font-semibold text-base-content mb-4">
            Son Aktiviteler
          </h3>
          {data.recentActivities.length === 0 ? (
            <p className="text-sm text-base-content/50">Henüz aktivite yok</p>
          ) : (
            <div className="space-y-2">
              {data.recentActivities.map((activity) => (
                <div
                  key={activity.id}
                  className="flex items-start justify-between py-2 border-b border-base-200 last:border-0"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />
                    <div>
                      <p className="text-sm text-base-content">
                        <span className="font-medium">
                          {(activity as { actor?: { full_name: string } }).actor?.full_name || "Sistem"}
                        </span>{" "}
                        <span className="text-base-content/60">
                          {getActionLabel(activity.action)}
                        </span>
                      </p>
                      <p className="text-xs text-base-content/40 mt-0.5">
                        {activity.entity_type} #{activity.entity_id.slice(0, 8)}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-base-content/40 flex-shrink-0 ml-4">
                    {formatRelative(activity.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function getActionLabel(action: string): string {
  const labels: Record<string, string> = {
    "auth.login": "sisteme giriş yaptı",
    "auth.logout": "sistemden çıkış yaptı",
    "task.created": "yeni görev oluşturdu",
    "task.updated": "görevi güncelledi",
    "task.deleted": "görevi sildi",
    "task.submitted": "görevi tamamlandı olarak işaretledi",
    "task.approved": "görevi onayladı",
    "task.rejected": "görevi reddetti",
    "user.created": "yeni kullanıcı oluşturdu",
    "user.updated": "kullanıcıyı güncelledi",
    "user.activated": "kullanıcıyı aktif yaptı",
    "user.deactivated": "kullanıcıyı pasif yaptı",
    "user.password_reset": "kullanıcı şifresini sıfırladı",
  };
  return labels[action] || action;
}
