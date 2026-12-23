using Microsoft.Extensions.DependencyInjection;
using Microsoft.JSInterop;
using Capybara.Models.Enums;

namespace Capybara.HashCheckService;
public class HashServiceFactory
{
    private readonly IServiceProvider _serviceProvider;
    public HashServiceFactory(IServiceProvider serviceProvider)
    {
        _serviceProvider = serviceProvider;
    }

    public IHashService Create(HashTypeEnum hashType)
    {
        var jsRuntime = _serviceProvider.GetRequiredService<IJSRuntime>();
        return new HashService(jsRuntime, hashType);
    }
}
