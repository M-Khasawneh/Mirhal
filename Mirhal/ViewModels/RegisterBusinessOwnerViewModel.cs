using System.ComponentModel.DataAnnotations;

namespace Mirhal.ViewModels
{
    public class RegisterBusinessOwnerViewModel
    {
        [Required]
        public string FullName { get; set; } = null!;


        [Required]
        [EmailAddress]
        public string Email { get; set; }=null!;


        [Required]
        public string PhoneNumber { get; set; }=null!;


        [Required]
        [DataType(DataType.Password)]
        public string Password { get; set; } = null!;


        [Required]
        [DataType(DataType.Password)]
        [Compare("Password")]
        public string ConfirmPassword { get; set; } = null!;


        [Required]
        public string CompanyName { get; set; } = null!;


        [Required]
        public string CompanyPhone { get; set; } = null!;



        [Required]
        public string City { get; set; } = null!;


        [Required]
        public IFormFile RegistrationCertificate { get; set; } = null!;


        [Required]
        public IFormFile TradeLicense { get; set; } = null!;




    }
}
