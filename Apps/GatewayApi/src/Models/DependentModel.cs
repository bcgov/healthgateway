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
namespace HealthGateway.GatewayApi.Models
{
    using System;
    using HealthGateway.Database.Constants;

    /// <summary>
    /// Represents a Dependent Model.
    /// </summary>
    public class DependentModel
    {
        /// <summary>
        /// Gets or sets the hdid of the dependent.
        /// </summary>
        public DependentInformation DependentInformation { get; set; } = new();

        /// <summary>
        /// Gets or sets the owner of the hdid.
        /// </summary>
        public string OwnerId { get; set; } = null!;

        /// <summary>
        /// Gets or sets the hdid which has delegated access to the owner Id.
        /// </summary>
        public string DelegateId { get; set; } = null!;

        /// <summary>
        /// Gets or sets the expiry date of the dependent.
        /// </summary>
        public DateOnly ExpiryDate { get; set; }

        /// <summary>
        /// Gets or sets the total number of users that have delegated access to this dependent.
        /// </summary>
        public int TotalDelegateCount { get; set; }

        /// <summary>
        /// Gets or sets the delegate reason code.
        /// </summary>
        public ResourceDelegateReason ReasonCode { get; set; }

        /// <summary>
        /// Gets or sets the version.
        /// </summary>
        public uint Version { get; set; }

        /// <summary>
        /// Gets or sets the date and time (UTC) the dependent was added.
        /// </summary>
        public DateTime CreationDateTime { get; set; }
    }
}
