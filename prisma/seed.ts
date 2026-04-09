import { PrismaClient, Role, TaskStatus, Priority } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Clean existing data
  await prisma.notification.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.taskComment.deleteMany();
  await prisma.taskStatusHistory.deleteMany();
  await prisma.task.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();

  // Create owner
  const ownerPasswordHash = await bcrypt.hash("owner123", 12);
  const owner = await prisma.user.create({
    data: {
      full_name: "Ahmet Yıldız",
      email: "owner@firma.com",
      username: "owner",
      password_hash: ownerPasswordHash,
      role: Role.owner,
      department: "Yönetim",
      is_active: true,
    },
  });
  console.log(`✅ Owner created: ${owner.email}`);

  // Create employees
  const emp1PasswordHash = await bcrypt.hash("employee123", 12);
  const employee1 = await prisma.user.create({
    data: {
      full_name: "Mehmet Kaya",
      email: "mehmet@firma.com",
      username: "mehmet",
      password_hash: emp1PasswordHash,
      role: Role.employee,
      department: "Yazılım",
      is_active: true,
    },
  });

  const emp2PasswordHash = await bcrypt.hash("employee123", 12);
  const employee2 = await prisma.user.create({
    data: {
      full_name: "Ayşe Demir",
      email: "ayse@firma.com",
      username: "ayse",
      password_hash: emp2PasswordHash,
      role: Role.employee,
      department: "Tasarım",
      is_active: true,
    },
  });

  const emp3PasswordHash = await bcrypt.hash("employee123", 12);
  const employee3 = await prisma.user.create({
    data: {
      full_name: "Fatma Şahin",
      email: "fatma@firma.com",
      username: "fatma",
      password_hash: emp3PasswordHash,
      role: Role.employee,
      department: "Yazılım",
      is_active: true,
    },
  });

  console.log(`✅ Employees created: ${employee1.email}, ${employee2.email}, ${employee3.email}`);

  const now = new Date();

  // Helper to add days
  const addDays = (days: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    return d;
  };
  const subtractDays = (days: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - days);
    return d;
  };

  // Create tasks
  const task1 = await prisma.task.create({
    data: {
      title: "API entegrasyonu geliştirme",
      description: "Ödeme sistemi API entegrasyonunun tamamlanması gerekmektedir. Stripe ve PayTR entegrasyonları dahil.",
      assigned_to_user_id: employee1.id,
      created_by_user_id: owner.id,
      priority: Priority.critical,
      status: TaskStatus.in_progress,
      start_at: subtractDays(3),
      due_at: addDays(2),
      department: "Yazılım",
      tags: ["backend", "api", "payment"],
    },
  });

  await prisma.taskStatusHistory.create({
    data: {
      task_id: task1.id,
      old_status: null,
      new_status: TaskStatus.pending,
      changed_by_user_id: owner.id,
      note: "Görev oluşturuldu",
    },
  });
  await prisma.taskStatusHistory.create({
    data: {
      task_id: task1.id,
      old_status: TaskStatus.pending,
      new_status: TaskStatus.in_progress,
      changed_by_user_id: employee1.id,
      note: "Çalışmaya başlandı",
    },
  });

  const task2 = await prisma.task.create({
    data: {
      title: "Dashboard UI tasarımı",
      description: "Yönetim paneli için modern ve responsive dashboard arayüzü tasarlanacak.",
      assigned_to_user_id: employee2.id,
      created_by_user_id: owner.id,
      priority: Priority.high,
      status: TaskStatus.submitted,
      start_at: subtractDays(7),
      due_at: subtractDays(1),
      submitted_completed_at: subtractDays(0),
      department: "Tasarım",
      tags: ["ui", "design", "dashboard"],
    },
  });

  await prisma.taskStatusHistory.createMany({
    data: [
      {
        task_id: task2.id,
        old_status: null,
        new_status: TaskStatus.pending,
        changed_by_user_id: owner.id,
      },
      {
        task_id: task2.id,
        old_status: TaskStatus.pending,
        new_status: TaskStatus.in_progress,
        changed_by_user_id: employee2.id,
      },
      {
        task_id: task2.id,
        old_status: TaskStatus.in_progress,
        new_status: TaskStatus.submitted,
        changed_by_user_id: employee2.id,
        note: "Tasarım tamamlandı, onay bekleniyor",
      },
    ],
  });

  const task3 = await prisma.task.create({
    data: {
      title: "Veritabanı optimizasyonu",
      description: "Yavaş çalışan PostgreSQL sorgularının optimize edilmesi ve index eklenmesi.",
      assigned_to_user_id: employee1.id,
      created_by_user_id: owner.id,
      priority: Priority.medium,
      status: TaskStatus.pending,
      start_at: addDays(1),
      due_at: addDays(10),
      department: "Yazılım",
      tags: ["database", "performance"],
    },
  });

  await prisma.taskStatusHistory.create({
    data: {
      task_id: task3.id,
      old_status: null,
      new_status: TaskStatus.pending,
      changed_by_user_id: owner.id,
    },
  });

  const task4 = await prisma.task.create({
    data: {
      title: "Mobil uygulama wireframe",
      description: "iOS ve Android için uygulama akışı ve wireframe hazırlanması.",
      assigned_to_user_id: employee2.id,
      created_by_user_id: owner.id,
      priority: Priority.high,
      status: TaskStatus.approved,
      start_at: subtractDays(14),
      due_at: subtractDays(5),
      submitted_completed_at: subtractDays(6),
      approved_completed_at: subtractDays(4),
      department: "Tasarım",
      tags: ["mobile", "wireframe", "ux"],
      approval_note: "Çok güzel bir çalışma olmuş, tebrikler!",
    },
  });

  await prisma.taskStatusHistory.createMany({
    data: [
      {
        task_id: task4.id,
        old_status: null,
        new_status: TaskStatus.pending,
        changed_by_user_id: owner.id,
      },
      {
        task_id: task4.id,
        old_status: TaskStatus.pending,
        new_status: TaskStatus.in_progress,
        changed_by_user_id: employee2.id,
      },
      {
        task_id: task4.id,
        old_status: TaskStatus.in_progress,
        new_status: TaskStatus.submitted,
        changed_by_user_id: employee2.id,
      },
      {
        task_id: task4.id,
        old_status: TaskStatus.submitted,
        new_status: TaskStatus.approved,
        changed_by_user_id: owner.id,
        note: "Çok güzel bir çalışma olmuş, tebrikler!",
      },
    ],
  });

  const task5 = await prisma.task.create({
    data: {
      title: "Güvenlik açığı kapatma",
      description: "OWASP Top 10 kontrolü yapılarak tespit edilen kritik güvenlik açıklarının giderilmesi.",
      assigned_to_user_id: employee1.id,
      created_by_user_id: owner.id,
      priority: Priority.critical,
      status: TaskStatus.rejected,
      start_at: subtractDays(10),
      due_at: subtractDays(3),
      submitted_completed_at: subtractDays(4),
      department: "Yazılım",
      tags: ["security", "owasp"],
      rejection_note: "Raporlama eksik kalmış. SQL injection testleri tekrar yapılmalı ve detaylı rapor hazırlanmalı.",
    },
  });

  await prisma.taskStatusHistory.createMany({
    data: [
      {
        task_id: task5.id,
        old_status: null,
        new_status: TaskStatus.pending,
        changed_by_user_id: owner.id,
      },
      {
        task_id: task5.id,
        old_status: TaskStatus.pending,
        new_status: TaskStatus.in_progress,
        changed_by_user_id: employee1.id,
      },
      {
        task_id: task5.id,
        old_status: TaskStatus.in_progress,
        new_status: TaskStatus.submitted,
        changed_by_user_id: employee1.id,
      },
      {
        task_id: task5.id,
        old_status: TaskStatus.submitted,
        new_status: TaskStatus.rejected,
        changed_by_user_id: owner.id,
        note: "SQL injection testleri eksik, tekrar düzenlensin.",
      },
    ],
  });

  const task6 = await prisma.task.create({
    data: {
      title: "E-posta şablonları hazırlama",
      description: "Sistem bildirimleri için HTML e-posta şablonlarının hazırlanması.",
      assigned_to_user_id: employee3.id,
      created_by_user_id: owner.id,
      priority: Priority.low,
      status: TaskStatus.in_progress,
      start_at: subtractDays(2),
      due_at: addDays(5),
      department: "Yazılım",
      tags: ["email", "template"],
    },
  });

  await prisma.taskStatusHistory.createMany({
    data: [
      {
        task_id: task6.id,
        old_status: null,
        new_status: TaskStatus.pending,
        changed_by_user_id: owner.id,
      },
      {
        task_id: task6.id,
        old_status: TaskStatus.pending,
        new_status: TaskStatus.in_progress,
        changed_by_user_id: employee3.id,
      },
    ],
  });

  // OVERDUE task
  const task7 = await prisma.task.create({
    data: {
      title: "Sunucu bakımı ve güncelleme",
      description: "Production sunucularının bakım penceresi açılarak güncelleme yapılması.",
      assigned_to_user_id: employee3.id,
      created_by_user_id: owner.id,
      priority: Priority.high,
      status: TaskStatus.in_progress,
      start_at: subtractDays(15),
      due_at: subtractDays(3),
      department: "Yazılım",
      tags: ["devops", "server"],
    },
  });

  await prisma.taskStatusHistory.createMany({
    data: [
      {
        task_id: task7.id,
        old_status: null,
        new_status: TaskStatus.pending,
        changed_by_user_id: owner.id,
      },
      {
        task_id: task7.id,
        old_status: TaskStatus.pending,
        new_status: TaskStatus.in_progress,
        changed_by_user_id: employee3.id,
      },
    ],
  });

  // Add comments
  await prisma.taskComment.createMany({
    data: [
      {
        task_id: task1.id,
        user_id: owner.id,
        comment: "Stripe entegrasyonu öncelikli yapılsın.",
      },
      {
        task_id: task1.id,
        user_id: employee1.id,
        comment: "Anlıyorum, bu hafta Stripe ile başlıyorum.",
      },
      {
        task_id: task5.id,
        user_id: employee1.id,
        comment: "Raporu güncelleyeceğim ve tekrar submit edeceğim.",
      },
    ],
  });

  // Add audit logs
  await prisma.auditLog.createMany({
    data: [
      {
        actor_user_id: owner.id,
        entity_type: "user",
        entity_id: employee1.id,
        action: "user.created",
        new_values: { email: employee1.email, role: "employee" },
      },
      {
        actor_user_id: owner.id,
        entity_type: "user",
        entity_id: employee2.id,
        action: "user.created",
        new_values: { email: employee2.email, role: "employee" },
      },
      {
        actor_user_id: owner.id,
        entity_type: "task",
        entity_id: task1.id,
        action: "task.created",
        new_values: { title: task1.title, priority: "critical" },
      },
      {
        actor_user_id: owner.id,
        entity_type: "task",
        entity_id: task4.id,
        action: "task.approved",
        new_values: { status: "approved", note: "Çok güzel bir çalışma" },
      },
      {
        actor_user_id: owner.id,
        entity_type: "task",
        entity_id: task5.id,
        action: "task.rejected",
        new_values: { status: "rejected", note: "SQL injection testleri eksik" },
      },
    ],
  });

  // Add notifications
  await prisma.notification.createMany({
    data: [
      {
        user_id: owner.id,
        title: "Yeni görev tamamlama bildirimi",
        message: `${employee2.full_name} "Dashboard UI tasarımı" görevini tamamlandı olarak işaretledi. Onay bekleniyor.`,
        type: "task_submitted",
        related_task_id: task2.id,
        is_read: false,
      },
      {
        user_id: employee2.id,
        title: "Göreviniz onaylandı",
        message: "\"Mobil uygulama wireframe\" göreviniz onaylandı.",
        type: "task_approved",
        related_task_id: task4.id,
        is_read: false,
      },
      {
        user_id: employee1.id,
        title: "Göreviniz reddedildi",
        message: "\"Güvenlik açığı kapatma\" göreviniz reddedildi. Detaylar için görev sayfasını kontrol edin.",
        type: "task_rejected",
        related_task_id: task5.id,
        is_read: false,
      },
      {
        user_id: employee3.id,
        title: "Gecikmiş görev",
        message: "\"Sunucu bakımı ve güncelleme\" görevi gecikmiş durumda.",
        type: "task_overdue",
        related_task_id: task7.id,
        is_read: false,
      },
    ],
  });

  console.log("✅ Sample tasks, comments, audit logs, and notifications created.");
  console.log("\n📋 Login credentials:");
  console.log("  Owner:     owner@firma.com     / owner123");
  console.log("  Employee1: mehmet@firma.com    / employee123");
  console.log("  Employee2: ayse@firma.com      / employee123");
  console.log("  Employee3: fatma@firma.com     / employee123");
  console.log("\n🎉 Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
