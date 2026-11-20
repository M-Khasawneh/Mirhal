namespace Mirhal.Models.Entities
{
    public class CompanyDocument
    {
        public int CompanyDocumentId { get; set; }
        public int CompanyId { get; set; }
        public string DocumentType { get; set; } = null!;
        public string FilePath { get; set; } = null!;
        public DateTime UploadedAt { get; set; }= DateTime.UtcNow;
        public Company Company { get; set; } = null!;
    }
}
