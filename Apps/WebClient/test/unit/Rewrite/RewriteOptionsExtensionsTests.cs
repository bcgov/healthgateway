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
namespace HealthGateway.WebClientTests.Rewrite
{
    using HealthGateway.WebClient.Server.Rewrite;
    using Microsoft.AspNetCore.Http;
    using Microsoft.AspNetCore.Rewrite;
    using Microsoft.Extensions.Logging.Abstractions;
    using Microsoft.Net.Http.Headers;
    using Xunit;

    /// <summary>
    /// RewriteOptionsExtensions's Unit Tests.
    /// </summary>
    public class RewriteOptionsExtensionsTests
    {
        /// <summary>
        /// AddLegacyRouteRedirects - redirects the legacy email verification link to the client app's route.
        /// </summary>
        /// <param name="path">The requested path.</param>
        /// <param name="query">The requested query string.</param>
        /// <param name="expectedLocation">The expected redirect location.</param>
        [Theory]
        [InlineData("/ValidateEmail/8293c9f1-77ed-46aa-9843-7767df93264f", "", "/validateEmail/8293c9f1-77ed-46aa-9843-7767df93264f")]
        [InlineData("/ValidateEmail/abc", "?x=1", "/validateEmail/abc?x=1")]
        public void ShouldRedirectLegacyValidateEmailLink(string path, string query, string expectedLocation)
        {
            // Arrange
            RewriteContext context = CreateContext(path, query);

            // Act
            ApplyRules(context);

            // Assert
            Assert.Equal(RuleResult.EndResponse, context.Result);
            Assert.Equal(StatusCodes.Status301MovedPermanently, context.HttpContext.Response.StatusCode);
            Assert.Equal(expectedLocation, context.HttpContext.Response.Headers[HeaderNames.Location].ToString());
        }

        /// <summary>
        /// AddLegacyRouteRedirects - leaves the client app's own routes alone.
        /// </summary>
        /// <param name="path">The requested path.</param>
        [Theory]
        [InlineData("/validateEmail/abc")]
        [InlineData("/ValidateEmail/")]
        [InlineData("/VALIDATEEMAIL/abc")]
        [InlineData("/home")]
        public void ShouldNotRedirectOtherPaths(string path)
        {
            // Arrange
            RewriteContext context = CreateContext(path, string.Empty);

            // Act
            ApplyRules(context);

            // Assert
            Assert.Equal(RuleResult.ContinueRules, context.Result);
            Assert.False(context.HttpContext.Response.Headers.ContainsKey(HeaderNames.Location));
        }

        private static RewriteContext CreateContext(string path, string query)
        {
            DefaultHttpContext httpContext = new();
            httpContext.Request.Path = path;
            httpContext.Request.QueryString = new QueryString(query);
            return new RewriteContext
            {
                HttpContext = httpContext,
                Logger = NullLogger.Instance,
                Result = RuleResult.ContinueRules,
            };
        }

        private static void ApplyRules(RewriteContext context)
        {
            RewriteOptions options = new RewriteOptions().AddLegacyRouteRedirects();
            foreach (IRule rule in options.Rules)
            {
                rule.ApplyRule(context);
            }
        }
    }
}
