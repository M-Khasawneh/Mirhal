using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Mirhal.Data;
using Mirhal.Models.Entities;
using Mirhal.Models.Enums;
using Mirhal.ViewModels;

namespace Mirhal.Controllers
{
    [Authorize(Policy = "AdminAccess")]
    public class AdminController : Controller
    {
        private readonly ApplicationDbContext _context;
        private readonly UserManager<ApplicationUser> _userManager;

        public AdminController(ApplicationDbContext context, UserManager<ApplicationUser> userManager)
        {
            _context = context;
            _userManager = userManager;
        }
        [HttpGet]
        public async Task<IActionResult> Index()
        {
            var totalCustomers = await _userManager.GetUsersInRoleAsync("Customer");
            var totalCompanies = await _context.Companies.CountAsync();
            var pendingCompanies = await _context.Companies.CountAsync(s => s.Status == CompanyApprovalStatus.Pending);
            var approvedCompanies = await _context.Companies.CountAsync(s => s.Status == CompanyApprovalStatus.Approved);
            var rejectedCompanies = await _context.Companies.CountAsync(s => s.Status == CompanyApprovalStatus.Rejected);
            var suspendedCompanies = await _context.Companies.CountAsync(s => s.IsSuspended);

            var model = new AdminDashboardViewModel()
            {
                TotalCompanies = totalCompanies,
                PendingCompanies = pendingCompanies,
                ApprovedCompanies = approvedCompanies,
                RejectedCompanies = rejectedCompanies,
                SuspendedCompanies = suspendedCompanies,
                TotalCustomers = totalCustomers.Count

            };
            return View(model);

        }
        [HttpGet]
        public async Task<IActionResult> CompanyApplications()
        {
            var companies = await _context.Companies
                .Where(s => s.Status == CompanyApprovalStatus.Pending)
                .OrderBy(s => s.CompanyId)
                .Select(s => new CompanyApplicationViewModel
                {
                    CompanyId = s.CompanyId,
                    CompanyName = s.CompanyName,
                    OwnerName = s.User.FullName,
                    City = s.City,
                    CompanyPhone = s.CompanyPhone,
                })
                .ToListAsync();

            return View(companies);
        }


    }
}
