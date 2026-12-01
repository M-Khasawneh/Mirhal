
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Mirhal.Models.Entities;
using Mirhal.Models.Enums;

namespace Mirhal.Data
{
    public class ApplicationDbContext : IdentityDbContext<ApplicationUser>
    {
        public ApplicationDbContext(
            DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }

        // =========================
        // DbSets
        // =========================

        public DbSet<Company> Companies { get; set; } = null!;
        public DbSet<CompanyDocument> CompanyDocuments { get; set; } = null!;
        public DbSet<Car> Cars { get; set; } = null!;
        public DbSet<CarImage> CarImages { get; set; } = null!;
        public DbSet<Booking> Bookings { get; set; } = null!;
        public DbSet<Payment> Payments { get; set; } = null!;
        public DbSet<Refund> Refunds { get; set; } = null!;
        public DbSet<Commission> Commissions { get; set; } = null!;
        public DbSet<Notification> Notifications { get; set; } = null!;
        public DbSet<PlatformSettings> PlatformSettings { get; set; } = null!;
        public DbSet<AuditLog> AuditLogs { get; set; }

        protected override void OnModelCreating(ModelBuilder builder)
        {
            base.OnModelCreating(builder);

            // =========================
            // ApplicationUser
            // =========================

            builder.Entity<ApplicationUser>(entity =>
            {
                entity.Property(u => u.FullName)
                    .HasMaxLength(150);

                entity.Property(u => u.ProfileImagePath)
                    .HasMaxLength(500);
            });

            // =========================
            // Company
            // =========================

            builder.Entity<Company>(entity =>
            {
                entity.Property(c => c.CompanyName)
                    .HasMaxLength(150)
                    .IsRequired();

                entity.Property(c => c.CompanyDescription)
                    .HasMaxLength(1500);

                entity.Property(c => c.CompanyPhone)
                    .HasMaxLength(15)
                    .IsRequired();

                entity.Property(c => c.Address)
                    .HasMaxLength(250);


                entity.Property(c => c.City)
                    .HasMaxLength(50)
                    .IsRequired();

                entity.Property(c => c.LogoPath)
                    .HasMaxLength(500);

                entity.Property(c => c.UserId)
                    .IsRequired();

                entity.Property(c => c.DepositPercentage)
                    .HasPrecision(5, 2);

                entity.Property(c => c.Status)
                    .HasDefaultValue(CompanyApprovalStatus.Pending);

                entity.Property(c => c.IsSuspended)
                    .HasDefaultValue(false);

                entity.ToTable(t =>
                {
                    t.HasCheckConstraint(
                        "CK_Company_DepositPercentage",
                        "[DepositPercentage] BETWEEN 10 AND 100");
                });

                entity.HasIndex(c => c.UserId)
                    .IsUnique();

                entity.HasOne(c => c.User)
                    .WithOne()
                    .HasForeignKey<Company>(c => c.UserId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // =========================
            // CompanyDocument
            // =========================

            builder.Entity<CompanyDocument>(entity =>
            {
                entity.Property(d => d.DocumentType)
                    .HasMaxLength(100)
                    .IsRequired();

                entity.Property(d => d.FilePath)
                    .HasMaxLength(500)
                    .IsRequired();

                entity.HasOne(d => d.Company)
                    .WithMany(c => c.CompanyDocuments)
                    .HasForeignKey(d => d.CompanyId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // =========================
            // Car
            // =========================

            builder.Entity<Car>(entity =>
            {
                entity.Property(c => c.CarName)
                    .HasMaxLength(150)
                    .IsRequired();

                entity.Property(c => c.Model)
                    .HasMaxLength(150)
                    .IsRequired();

                entity.Property(c => c.Description)
                    .HasMaxLength(1500);

                entity.Property(c => c.DailyPrice)
                    .HasPrecision(6, 2);

                entity.Property(c => c.IsHidden)
                    .HasDefaultValue(false);

                entity.Property(c => c.IsArchived)
                    .HasDefaultValue(false);

                entity.ToTable(t =>
                {
                    t.HasCheckConstraint(
                        "CK_Car_DailyPrice",
                        "[DailyPrice] > 0");

                    t.HasCheckConstraint(
                        "CK_Car_Year",
                        "[Year] BETWEEN 1950 AND 2060");

                    t.HasCheckConstraint(
                        "CK_Car_Seats",
                        "[Seats] BETWEEN 1 AND 20");

                    t.HasCheckConstraint(
                        "CK_Car_UpdatedAt",
                        "[UpdatedAt] IS NULL OR [UpdatedAt] >= [CreatedAt]");
                });

                entity.HasOne(c => c.Company)
                    .WithMany(c => c.Cars)
                    .HasForeignKey(c => c.CompanyId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // =========================
            // CarImage
            // =========================

            builder.Entity<CarImage>(entity =>
            {
                entity.Property(i => i.ImagePath)
                    .HasMaxLength(500)
                    .IsRequired();

                entity.Property(i => i.IsCover)
                    .HasDefaultValue(false);

                entity.ToTable(t =>
                {
                    t.HasCheckConstraint(
                        "CK_CarImage_DisplayOrder",
                        "[DisplayOrder] BETWEEN 1 AND 10");
                });

                entity.HasIndex(i => new
                {
                    i.CarId,
                    i.DisplayOrder
                })
                    .IsUnique();

                entity.HasIndex(i => new
                {
                    i.CarId,
                    i.IsCover
                })
                    .IsUnique()
                    .HasFilter("[IsCover] = 1");

                entity.HasOne(i => i.Car)
                    .WithMany(c => c.CarImages)
                    .HasForeignKey(i => i.CarId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // =========================
            // Booking
            // =========================

            builder.Entity<Booking>(entity =>
            {
                entity.Property(b => b.CustomerId)
                    .IsRequired();

                entity.Property(b => b.DailyPrice)
                    .HasPrecision(18, 2);

                entity.Property(b => b.TotalPrice)
                    .HasPrecision(18, 2);

                entity.Property(b => b.DepositPercentage)
                    .HasPrecision(5, 2);

                entity.Property(b => b.DepositAmount)
                    .HasPrecision(18, 2);

                entity.Property(b => b.Status)
                    .HasDefaultValue(BookingStatus.Pending);

                entity.Property(b => b.CancellationReason)
                    .HasMaxLength(1000);

                entity.Property(b => b.CustomerIdImagePath)
                    .HasMaxLength(500)
                    .IsRequired();

                entity.ToTable(t =>
                {
                    t.HasCheckConstraint(
                        "CK_Booking_Dates",
                        "[StartDate] < [EndDate]");

                    t.HasCheckConstraint(
                        "CK_Booking_DailyPrice",
                        "[DailyPrice] > 0");

                    t.HasCheckConstraint(
                        "CK_Booking_TotalPrice",
                        "[TotalPrice] > 0");

                    t.HasCheckConstraint(
                        "CK_Booking_DepositPercentage",
                        "[DepositPercentage] BETWEEN 10 AND 100");

                    t.HasCheckConstraint(
                        "CK_Booking_DepositAmount",
                        "[DepositAmount] > 0 AND [DepositAmount] <= [TotalPrice]");
                });

                entity.HasIndex(b => new
                {
                    b.CarId,
                    b.StartDate,
                    b.EndDate
                });

                entity.HasOne(b => b.Car)
                    .WithMany(c => c.Bookings)
                    .HasForeignKey(b => b.CarId)
                    .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(b => b.Customer)
                    .WithMany()
                    .HasForeignKey(b => b.CustomerId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // =========================
            // Payment
            // =========================

            builder.Entity<Payment>(entity =>
            {
                entity.Property(p => p.Amount)
                    .HasPrecision(18, 2);

                entity.Property(p => p.PaymentMethod)
                    .HasMaxLength(50)
                    .IsRequired();

                entity.Property(p => p.TransactionReference)
                    .HasMaxLength(150);

                entity.Property(p => p.Status)
                    .HasDefaultValue(PaymentStatus.Pending);

                entity.ToTable(t =>
                {
                    t.HasCheckConstraint(
                        "CK_Payment_Amount",
                        "[Amount] > 0");

                    t.HasCheckConstraint(
                        "CK_Payment_PaidAt",
                        "[PaidAt] IS NULL OR [PaidAt] >= [CreatedAt]");
                });

                entity.HasOne(p => p.Booking)
                    .WithMany(b => b.Payments)
                    .HasForeignKey(p => p.BookingId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // =========================
            // Refund
            // =========================

            builder.Entity<Refund>(entity =>
            {
                entity.Property(r => r.Amount)
                    .HasPrecision(18, 2);

                entity.Property(r => r.Reason)
                    .HasMaxLength(1000)
                    .IsRequired();

                entity.Property(r => r.Status)
                    .HasDefaultValue(RefundStatus.Pending);

                entity.ToTable(t =>
                {
                    t.HasCheckConstraint(
                        "CK_Refund_Amount",
                        "[Amount] > 0");

                    t.HasCheckConstraint(
                        "CK_Refund_RefundedAt",
                        "[RefundedAt] IS NULL OR [RefundedAt] >= [CreatedAt]");
                });

                entity.HasOne(r => r.Payment)
                    .WithMany(p => p.Refunds)
                    .HasForeignKey(r => r.PaymentId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // =========================
            // Commission
            // =========================

            builder.Entity<Commission>(entity =>
            {
                entity.Property(c => c.Percentage)
                    .HasPrecision(5, 2);

                entity.Property(c => c.Amount)
                    .HasPrecision(18, 2);

                entity.Property(c => c.Status)
                    .HasDefaultValue(CommissionStatus.Pending);

                entity.ToTable(t =>
                {
                    t.HasCheckConstraint(
                        "CK_Commission_Percentage",
                        "[Percentage] BETWEEN 0 AND 100");

                    t.HasCheckConstraint(
                        "CK_Commission_Amount",
                        "[Amount] >= 0");

                    t.HasCheckConstraint(
                        "CK_Commission_PaidAt",
                        "[PaidAt] IS NULL OR [PaidAt] >= [CreatedAt]");
                });

                entity.HasOne(c => c.Booking)
                    .WithOne(b => b.Commission)
                    .HasForeignKey<Commission>(c => c.BookingId)
                    .OnDelete(DeleteBehavior.Restrict);


            });

            // =========================
            // Notification
            // =========================

            builder.Entity<Notification>(entity =>
            {
                entity.Property(n => n.UserId)
                    .IsRequired();

                entity.Property(n => n.Title)
                    .HasMaxLength(200)
                    .IsRequired();

                entity.Property(n => n.Message)
                    .HasMaxLength(2000)
                    .IsRequired();

                entity.Property(n => n.IsRead)
                    .HasDefaultValue(false);

                entity.ToTable(t =>
                {
                    t.HasCheckConstraint(
                        "CK_Notification_ReadAt",
                        "[ReadAt] IS NULL OR [ReadAt] >= [CreatedAt]");
                });

                entity.HasOne(n => n.User)
                    .WithMany()
                    .HasForeignKey(n => n.UserId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // =========================
            // PlatformSettings
            // =========================

            builder.Entity<PlatformSettings>(entity =>
            {
                entity.Property(s => s.CommissionPercentage)
                    .HasPrecision(5, 2);

                entity.ToTable(t =>
                {
                    t.HasCheckConstraint(
                        "CK_PlatformSettings_CommissionPercentage",
                        "[CommissionPercentage] BETWEEN 0 AND 100");
                });
            });
            builder.Entity<AuditLog>(entity =>
            {
                entity
                .Property(a => a.Action)
                .HasMaxLength(100);

                entity
                .Property(a => a.EntityName)
                .HasMaxLength(100);
                entity
                .Property(a => a.EntityId)
                .HasMaxLength(450);
                entity
                .Property(a => a.OldValue)
                .HasMaxLength(500);
                entity
                .Property(a => a.NewValue)
                .HasMaxLength(500);
                entity
                .Property(a => a.Reason)
                .HasMaxLength(1000);

                entity
                .HasOne(a => a.Admin)
                .WithMany()
                .HasForeignKey(a => a.AdminId)
                .OnDelete(DeleteBehavior.Restrict);
            });
        }
    }
}
