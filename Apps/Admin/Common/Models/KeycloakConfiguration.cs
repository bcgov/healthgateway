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
namespace HealthGateway.Admin.Common.Models
{
    /// <summary>
    /// Keycloak settings used by external clients when signing in.
    /// </summary>
    public class KeycloakConfiguration
    {
        /// <summary>
        /// The query parameter Keycloak reads the identity provider hint from.
        /// </summary>
        public const string DefaultIdpHintKey = "kc_idp_hint";

        /// <summary>
        /// Gets or sets the name of the query parameter that carries the identity provider hint.
        /// </summary>
        public string IdpHintKey { get; set; } = DefaultIdpHintKey;

        /// <summary>
        /// Gets or sets the alias of the identity provider Keycloak should send users to, skipping its login page.
        /// No hint is sent when this is empty.
        /// </summary>
        public string? IdpHint { get; set; }
    }
}
