namespace Mirhal.Models.Entities
{
    public class CarImage
    {
        public int CarImageId { get; set; }

        public string ImagePath { get; set; } = null!;
        public bool IsCover { get; set; }

        public int DisplayOrder { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public int CarId { get; set; }
        public Car Car { get; set; }= null!;


    }
}
