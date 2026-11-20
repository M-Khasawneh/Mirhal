using Mirhal.Models.Enums;
namespace Mirhal.Models.Entities
{
    public class Refund
    {
        public int RefundId { get; set; }
        public int PaymentId { get; set; }
        public decimal Amount { get; set; }
        public string Reason { get; set; } = null!;
        public RefundStatus Status { get; set; }
        public DateTime CreatedAt { get; set; }= DateTime.UtcNow;
        public DateTime? RefundedAt { get; set; }
        public Payment Payment { get; set; } = null!;
    }
}
