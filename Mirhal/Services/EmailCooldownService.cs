using Microsoft.Extensions.Caching.Memory;

namespace Mirhal.Services
{
    public class EmailCooldownService
    {
        private readonly IMemoryCache _cache;
        private readonly object _lock = new object();

        public EmailCooldownService(IMemoryCache cache)
        {
            _cache = cache;
        }

        public bool TryStartCooldown(string userId)
        {
            var key = $"EmailConfirmationCooldown:{userId}";

            lock (_lock)
            {
                if (_cache.TryGetValue(key, out _))
                {
                    return false;
                }

                var expiresAt = DateTimeOffset.UtcNow.AddSeconds(30);

                _cache.Set(
                    key,
                    expiresAt,
                    expiresAt
                );

                return true;
            }
        }

        public int GetRemainingSeconds(string userId)
        {
            var key = $"EmailConfirmationCooldown:{userId}";

            if (_cache.TryGetValue<DateTimeOffset>(key, out var expiresAt))
            {
                var remaining = expiresAt - DateTimeOffset.UtcNow;

                return Math.Max(
                    0,
                    (int)Math.Ceiling(remaining.TotalSeconds)
                );
            }

            return 0;
        }
    }
}