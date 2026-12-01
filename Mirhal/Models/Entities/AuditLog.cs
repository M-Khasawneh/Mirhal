using System.ComponentModel.DataAnnotations;

namespace Mirhal.Models.Entities
{
    public class AuditLog
    {
        public int AuditLogId { get; set; }
        public string AdminId { get; set; } = null!;

        [MaxLength(100)]
        public string Action { get; set; } = null!;


        [MaxLength(100)]
        public string EntityName { get; set; } = null!;


        [MaxLength(450)]
        public string EntityId { get; set; } = null!;


        [MaxLength(500)]
        public string? OldValue { get; set; }


        [MaxLength(500)]
        public string? NewValue { get; set; }


        [MaxLength(1000)]
        public string? Reason { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public ApplicationUser Admin { get; set; } = null!;
    }
}
