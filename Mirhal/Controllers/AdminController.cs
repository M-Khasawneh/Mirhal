using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Mirhal.Data;
using Mirhal.Models.Entities;
using Mirhal.Models.Enums;
using Mirhal.Services;
using Mirhal.ViewModels;

namespace Mirhal.Controllers
{
    [Authorize(Policy = "AdminAccess")]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]

    public class AdminController : Controller
    {
        private readonly ApplicationDbContext _context;
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly FileUploadService _fileUploadService;
        public AdminController(ApplicationDbContext context, UserManager<ApplicationUser> userManager, FileUploadService fileUploadService)
        {
            _context = context;
            _userManager = userManager;
            _fileUploadService = fileUploadService;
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
        [HttpGet]
        public async Task<IActionResult> CompanyApplicationDetails(int id)
        {
            var companyDetails = await _context.Companies
                .AsNoTracking()

                .Include(s => s.User)
                .Include(s => s.CompanyDocuments)
                .FirstOrDefaultAsync(s => s.CompanyId == id && s.Status == CompanyApprovalStatus.Pending);


            if (companyDetails == null)
            {
                TempData["ErrorMessage"] = "This application does not exist or is no longer pending review.";
                return RedirectToAction("CompanyApplications", "Admin");
            }
            return View(companyDetails);
        }


        [HttpGet]
        public async Task<IActionResult> ViewCompanyDocument(int id)
        {
            var companyDocument = await _context.CompanyDocuments
                .AsNoTracking()
                .FirstOrDefaultAsync(d => d.CompanyDocumentId == id && d.Company.Status == CompanyApprovalStatus.Pending);

            if (companyDocument == null)
            {
                return NotFound();
            }
            var filePath = _fileUploadService
        .GetFilePath(companyDocument.FilePath);

            if (filePath == null)
            {
                return NotFound();
            }

            var extension = Path.GetExtension(filePath)
                .ToLowerInvariant();

            var contentType = extension switch
            {
                ".pdf" => "application/pdf",
                ".jpg" => "image/jpeg",
                ".jpeg" => "image/jpeg",
                ".png" => "image/png",
                _ => "application/octet-stream"
            };

            Response.Headers["X-Content-Type-Options"] = "nosniff";

            return PhysicalFile(filePath, contentType);

        }


    }
}
