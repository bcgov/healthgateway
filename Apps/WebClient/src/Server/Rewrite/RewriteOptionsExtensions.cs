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
namespace HealthGateway.WebClient.Server.Rewrite
{
    using Microsoft.AspNetCore.Http;
    using Microsoft.AspNetCore.Rewrite;

    /// <summary>
    /// Rewrite rules for links sent before the client app's routes were renamed.
    /// </summary>
    public static class RewriteOptionsExtensions
    {
        /// <summary>
        /// Adds redirects from legacy link casings to the client app's routes.
        /// Email verification links were sent as /ValidateEmail/{inviteKey}, but the client app matches routes
        /// case-sensitively and serves /validateEmail/{inviteKey}. The regex is case-sensitive, so the
        /// lowercase route is left alone.
        /// </summary>
        /// <param name="options">The rewrite options to add the rules to.</param>
        /// <returns>The same rewrite options, for chaining.</returns>
        public static RewriteOptions AddLegacyRouteRedirects(this RewriteOptions options)
        {
            return options.AddRedirect("^ValidateEmail/(.+)$", "validateEmail/$1", StatusCodes.Status301MovedPermanently);
        }
    }
}
