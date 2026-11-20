using System.ComponentModel.DataAnnotations;
namespace Mirhal.ViewModels
{
    public class RegisterCustomerViewModel
    {
        [Required]
        public string FullName { get; set; } = null!;

        [Required]
        [EmailAddress]
        public string Email { get; set; }=null!;

        [Required]
        public string PhoneNumber { get; set; } = null!;



        [Required(ErrorMessage ="Password is required")]
        [StringLength(100,MinimumLength =6,ErrorMessage = "The password must be at least 6 characters.")]
        [DataType(DataType.Password)]
        public string Password { get; set; } = null!;


        [Required]
        [Compare("Password")]
        public string ConfirmPassword { get; set; } = null!;

    }
}
