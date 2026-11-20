using Microsoft.AspNetCore.Identity;
namespace Mirhal.Models.Entities
{
    public class ApplicationUser : IdentityUser
    {
        public string? FullName {get;set;}
        public string? ProfileImagePath {get;set;}

    }
}
