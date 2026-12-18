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
namespace HealthGateway.Admin.Tests.Store
{
    using System;
    using System.Net.Http;
    using System.Threading.Tasks;
    using Fluxor;
    using HealthGateway.Admin.Client.Api;
    using HealthGateway.Admin.Client.Store.HealthData;
    using HealthGateway.Admin.Common.Models;
    using Microsoft.Extensions.Logging.Abstractions;
    using Moq;
    using Xunit;

    /// <summary>
    /// Unit tests for the BC Cancer screening letter effects in <see cref="HealthDataEffects"/>.
    /// </summary>
    public class HealthDataEffectsTests
    {
        private const string Phn = "9735361219";
        private const string NoticeId = "F103D650-5B69-3D0F-15F7-9DCD110A3456";

        /// <summary>
        /// A successful lookup dispatches the success action with the request's ID and the result.
        /// </summary>
        /// <param name="found">The value the lookup returns.</param>
        /// <returns>A <see cref="Task"/> representing the asynchronous unit test.</returns>
        [Theory]
        [InlineData(true)]
        [InlineData(false)]
        public async Task ShouldDispatchLookupSuccess(bool found)
        {
            // Arrange
            Guid requestId = Guid.NewGuid();
            Mock<ISupportApi> supportApiMock = new();
            supportApiMock
                .Setup(s => s.LookupBcCancerScreeningLetterAsync(It.Is<BcCancerScreeningLetterRequest>(r => r.Phn == Phn && r.NoticeId == NoticeId)))
                .ReturnsAsync(found);
            Mock<IDispatcher> dispatcherMock = new();

            // Act
            await CreateEffects(supportApiMock).HandleLookupBcCancerScreeningLetterAction(CreateLookupAction(requestId), dispatcherMock.Object);

            // Assert
            dispatcherMock.Verify(d => d.Dispatch(It.Is<object>(a => a is HealthDataActions.LookupBcCancerScreeningLetterSuccessAction && ((HealthDataActions.LookupBcCancerScreeningLetterSuccessAction)a).RequestId == requestId && ((HealthDataActions.LookupBcCancerScreeningLetterSuccessAction)a).Data == found)), Times.Once());
        }

        /// <summary>
        /// A failed or timed out lookup dispatches the failure action with the request's ID, so the loading state is cleared.
        /// </summary>
        /// <returns>A <see cref="Task"/> representing the asynchronous unit test.</returns>
        [Fact]
        public async Task ShouldDispatchLookupFailureWhenRequestFailsOrTimesOut()
        {
            foreach (Exception exception in new Exception[] { new HttpRequestException("Failed"), new TaskCanceledException("Timed out") })
            {
                // Arrange
                Guid requestId = Guid.NewGuid();
                Mock<ISupportApi> supportApiMock = new();
                supportApiMock
                    .Setup(s => s.LookupBcCancerScreeningLetterAsync(It.IsAny<BcCancerScreeningLetterRequest>()))
                    .ThrowsAsync(exception);
                Mock<IDispatcher> dispatcherMock = new();

                // Act
                await CreateEffects(supportApiMock).HandleLookupBcCancerScreeningLetterAction(CreateLookupAction(requestId), dispatcherMock.Object);

                // Assert
                dispatcherMock.Verify(d => d.Dispatch(It.Is<object>(a => a is HealthDataActions.LookupBcCancerScreeningLetterFailureAction && ((HealthDataActions.LookupBcCancerScreeningLetterFailureAction)a).RequestId == requestId)), Times.Once());
            }
        }

        /// <summary>
        /// A successful removal dispatches the success action with the request's ID.
        /// </summary>
        /// <returns>A <see cref="Task"/> representing the asynchronous unit test.</returns>
        [Fact]
        public async Task ShouldDispatchRemoveSuccess()
        {
            // Arrange
            Guid requestId = Guid.NewGuid();
            Mock<ISupportApi> supportApiMock = new();
            supportApiMock
                .Setup(s => s.RemoveBcCancerScreeningLetterAsync(It.Is<BcCancerScreeningLetterRequest>(r => r.Phn == Phn && r.NoticeId == NoticeId)))
                .Returns(Task.CompletedTask);
            Mock<IDispatcher> dispatcherMock = new();

            // Act
            await CreateEffects(supportApiMock).HandleRemoveBcCancerScreeningLetterAction(CreateRemoveAction(requestId), dispatcherMock.Object);

            // Assert
            dispatcherMock.Verify(d => d.Dispatch(It.Is<object>(a => a is HealthDataActions.RemoveBcCancerScreeningLetterSuccessAction && ((HealthDataActions.RemoveBcCancerScreeningLetterSuccessAction)a).RequestId == requestId)), Times.Once());
        }

        /// <summary>
        /// A failed or timed out removal dispatches the failure action with the request's ID, so the loading state is cleared.
        /// </summary>
        /// <returns>A <see cref="Task"/> representing the asynchronous unit test.</returns>
        [Fact]
        public async Task ShouldDispatchRemoveFailureWhenRequestFailsOrTimesOut()
        {
            foreach (Exception exception in new Exception[] { new HttpRequestException("Failed"), new TaskCanceledException("Timed out") })
            {
                // Arrange
                Guid requestId = Guid.NewGuid();
                Mock<ISupportApi> supportApiMock = new();
                supportApiMock
                    .Setup(s => s.RemoveBcCancerScreeningLetterAsync(It.IsAny<BcCancerScreeningLetterRequest>()))
                    .ThrowsAsync(exception);
                Mock<IDispatcher> dispatcherMock = new();

                // Act
                await CreateEffects(supportApiMock).HandleRemoveBcCancerScreeningLetterAction(CreateRemoveAction(requestId), dispatcherMock.Object);

                // Assert
                dispatcherMock.Verify(d => d.Dispatch(It.Is<object>(a => a is HealthDataActions.RemoveBcCancerScreeningLetterFailureAction && ((HealthDataActions.RemoveBcCancerScreeningLetterFailureAction)a).RequestId == requestId)), Times.Once());
            }
        }

        private static HealthDataEffects CreateEffects(Mock<ISupportApi> supportApiMock)
        {
            return new(NullLogger<HealthDataEffects>.Instance, supportApiMock.Object);
        }

        private static HealthDataActions.LookupBcCancerScreeningLetterAction CreateLookupAction(Guid requestId)
        {
            return new() { Phn = Phn, NoticeId = NoticeId, RequestId = requestId };
        }

        private static HealthDataActions.RemoveBcCancerScreeningLetterAction CreateRemoveAction(Guid requestId)
        {
            return new() { Phn = Phn, NoticeId = NoticeId, RequestId = requestId };
        }
    }
}
