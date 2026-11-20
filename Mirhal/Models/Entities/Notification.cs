using Microsoft.AspNetCore.Identity;

namespace Mirhal.Models.Entities
{
    public class Notification
    {
        public int NotificationId { get; set; }
        public string UserId { get; set; } = null!;
        public string Title { get; set; } = null!;
        public string Message  { get; set; } = null!;
        public bool IsRead { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? ReadAt { get; set; }
        public ApplicationUser User { get; set; } = null!;
    }
}
