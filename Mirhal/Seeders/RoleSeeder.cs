using Microsoft.AspNetCore.Identity;

namespace Mirhal.Seeders
{
    public static class RoleSeeder
    {
        public static async Task SeedRolesAsync(RoleManager<IdentityRole> roleManager)
        {
            string[] roles = { "SystemOwner", "BusinessOwner", "Customer" };
            foreach(var role in roles)
            {
                if (!await roleManager.RoleExistsAsync(role))
                {
                   var result= await roleManager.CreateAsync(new IdentityRole(role));

                if (!result.Succeeded)
                {
                        var errors = string.Join(", ", result.Errors.Select(e => e.Description));
                        throw new InvalidOperationException(
                                $"Failed to create role '{role}': {errors}");
                    }
                }   

            }
        }
    }
}
