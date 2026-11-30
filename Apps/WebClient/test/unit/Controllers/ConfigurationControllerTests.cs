//-------------------------------------------------------------------------
// Copyright © 2019 Province of British Columbia
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
// http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
//-------------------------------------------------------------------------
namespace HealthGateway.WebClientTests.Controllers
{
    using System.Linq;
    using System.Net;
    using System.Reflection;
    using System.Threading;
    using System.Threading.Tasks;
    using HealthGateway.WebClient.Server.Controllers;
    using HealthGateway.WebClient.Server.Models;
    using HealthGateway.WebClient.Server.Services;
    using Microsoft.AspNetCore.Http;
    using Microsoft.AspNetCore.Mvc;
    using Moq;
    using Xunit;

    /// <summary>
    /// ConfigurationController's Unit Tests.
    /// </summary>
    public class ConfigurationControllerTests
    {
        /// <summary>
        /// The configuration answers on the web client's path and on the mobile app's gateway path.
        /// </summary>
        [Fact]
        public void IndexAnswersWebAndMobilePaths()
        {
            MethodInfo index = typeof(ConfigurationController).GetMethod(nameof(ConfigurationController.Index))!;
            string?[] templates = index.GetCustomAttributes<HttpGetAttribute>().Select(a => a.Template).ToArray();

            Assert.Equal(2, templates.Length);
            Assert.Contains(templates, t => t is null);
            Assert.Contains("~/api/mobileservice/configuration", templates);
        }

        /// <summary>
        /// Index returns the service's configuration with the caller's address.
        /// </summary>
        /// <returns>representing the asynchronous unit test.</returns>
        [Fact]
        public async Task IndexReturnsConfigurationWithClientIp()
        {
            ExternalConfiguration expected = new();
            Mock<IConfigurationService> service = new();
            service.Setup(s => s.GetConfigurationAsync(It.IsAny<CancellationToken>())).ReturnsAsync(expected);
            DefaultHttpContext httpContext = new();
            httpContext.Connection.RemoteIpAddress = IPAddress.Parse("10.1.2.3");
            ConfigurationController controller = new(service.Object)
            {
                ControllerContext = new ControllerContext { HttpContext = httpContext },
            };

            ExternalConfiguration actual = await controller.Index(CancellationToken.None);

            Assert.Same(expected, actual);
            Assert.Equal("10.1.2.3", actual.WebClient.ClientIp);
        }
    }
}
