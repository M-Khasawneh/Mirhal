using Microsoft.AspNetCore.Identity;
using Mirhal.Data;
using Mirhal.Models.Entities;

namespace Mirhal.Seeders
{
    public static class AdminSeeder
    {


        public static async Task SeedAdminAsync(UserManager<ApplicationUser> userManager, IConfiguration configuration, ApplicationDbContext context)
        {
            var admins = await userManager.GetUsersInRoleAsync("SystemOwner");
            if (admins.Count > 0)
            {
                return;
            }



            var fullName = configuration["Admin:FullName"];
            var email = configuration["Admin:Email"];
            var password = configuration["Admin:Password"];

            if (string.IsNullOrWhiteSpace(fullName) ||
                string.IsNullOrWhiteSpace(email) ||
                string.IsNullOrWhiteSpace(password))
            {
                throw new InvalidOperationException("Admin configuration is missing or incomplete.");
            }
            await using var transaction = await context.Database.BeginTransactionAsync();
            var admin = new ApplicationUser()
            {
                FullName = fullName,
                Email = email,
                UserName = email,
                EmailConfirmed = true,

            };

            var result = await userManager.CreateAsync(admin, password);
            if (!result.Succeeded)
            {
                var errors = string.Join(", ", result.Errors.Select(e => e.Description));
                throw new InvalidOperationException($"Failed to create admin account: {errors}");

            }

            var resultRole = await userManager.AddToRoleAsync(admin, "SystemOwner");
            if (!resultRole.Succeeded)
            {
                var errors = string.Join(", ", resultRole.Errors.Select(e => e.Description));
                throw new InvalidOperationException($"Failed to assign admin role: {errors}");

            }
            await transaction.CommitAsync();

        }


    }
}
