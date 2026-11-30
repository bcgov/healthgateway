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
namespace HealthGateway.WebClient.Server.Controllers
{
    using Asp.Versioning;
    using Microsoft.AspNetCore.Http;
    using Microsoft.AspNetCore.Mvc;

    /// <summary>
    /// The mobile app's over-the-air update check (expo-updates), through Kong.
    /// </summary>
    [ApiController]
    [ApiVersion("1.0")]
    [Route("api/mobileservice/ota")]
    public class MobileOtaController : ControllerBase
    {
        /// <summary>
        /// Answers the update check with "no update" until updates are served. 204 is the protocol's answer for that, so
        /// a device doesn't count the check as an error.
        /// </summary>
        /// <returns>No content: there is no update.</returns>
        [HttpGet]
        [ProducesResponseType(StatusCodes.Status204NoContent)]
        public IActionResult Get()
        {
            return this.NoContent();
        }
    }
}
