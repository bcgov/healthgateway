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
    using HealthGateway.Admin.Client.Store;
    using HealthGateway.Admin.Client.Store.HealthData;
    using Xunit;

    /// <summary>
    /// Unit tests for the BC Cancer screening letter reducers in <see cref="HealthDataReducers"/>.
    /// </summary>
    public class HealthDataReducersTests
    {
        private const string Phn = "9735361219";
        private const string NoticeId = "F103D650-5B69-3D0F-15F7-9DCD110A3456";

        private static readonly RequestError Error = new() { Message = "Error" };

        /// <summary>
        /// Lookup completion for the current lookup is applied.
        /// </summary>
        [Fact]
        public void ShouldApplyLookupSuccessForCurrentRequest()
        {
            // Arrange
            Guid requestId = Guid.NewGuid();
            HealthDataState state = StartLookup(new(), requestId);

            // Act
            HealthDataState actual = HealthDataReducers.ReduceLookupBcCancerScreeningLetterSuccessAction(
                state,
                new() { RequestId = requestId, Data = true });

            // Assert
            Assert.False(actual.LookupBcCancerScreeningLetter.IsLoading);
            Assert.True(actual.LookupBcCancerScreeningLetter.Result);
        }

        /// <summary>
        /// Lookup completion for an earlier lookup is ignored, even when it was for the same PHN and notice ID.
        /// </summary>
        [Fact]
        public void ShouldIgnoreLookupSuccessForEarlierRequest()
        {
            // Arrange
            Guid earlierRequestId = Guid.NewGuid();
            Guid currentRequestId = Guid.NewGuid();
            HealthDataState state = StartLookup(StartLookup(new(), earlierRequestId), currentRequestId);

            // Act
            HealthDataState actual = HealthDataReducers.ReduceLookupBcCancerScreeningLetterSuccessAction(
                state,
                new() { RequestId = earlierRequestId, Data = true });

            // Assert
            Assert.Equal(state, actual);
            Assert.True(actual.LookupBcCancerScreeningLetter.IsLoading);
        }

        /// <summary>
        /// Lookup completions that arrive after the state was reset are ignored.
        /// </summary>
        [Fact]
        public void ShouldIgnoreLookupCompletionsAfterReset()
        {
            // Arrange
            Guid requestId = Guid.NewGuid();
            HealthDataState state = HealthDataReducers.ReduceResetStateAction(StartLookup(new(), requestId));

            // Act
            HealthDataState successState = HealthDataReducers.ReduceLookupBcCancerScreeningLetterSuccessAction(
                state,
                new() { RequestId = requestId, Data = true });
            HealthDataState failureState = HealthDataReducers.ReduceLookupBcCancerScreeningLetterFailureAction(
                state,
                new() { RequestId = requestId, Error = Error });

            // Assert
            Assert.Equal(state, successState);
            Assert.Equal(state, failureState);
        }

        /// <summary>
        /// Lookup failure for the current lookup is applied and for an earlier lookup is ignored.
        /// </summary>
        [Fact]
        public void ShouldApplyLookupFailureOnlyForCurrentRequest()
        {
            // Arrange
            Guid earlierRequestId = Guid.NewGuid();
            Guid currentRequestId = Guid.NewGuid();
            HealthDataState state = StartLookup(StartLookup(new(), earlierRequestId), currentRequestId);

            // Act
            HealthDataState staleState = HealthDataReducers.ReduceLookupBcCancerScreeningLetterFailureAction(
                state,
                new() { RequestId = earlierRequestId, Error = Error });
            HealthDataState currentState = HealthDataReducers.ReduceLookupBcCancerScreeningLetterFailureAction(
                state,
                new() { RequestId = currentRequestId, Error = Error });

            // Assert
            Assert.Equal(state, staleState);
            Assert.False(currentState.LookupBcCancerScreeningLetter.IsLoading);
            Assert.Null(currentState.LookupBcCancerScreeningLetter.Result);
            Assert.Equal(Error, currentState.LookupBcCancerScreeningLetter.Error);
        }

        /// <summary>
        /// Removal success for the current removal is applied and for an earlier removal is ignored.
        /// </summary>
        [Fact]
        public void ShouldApplyRemoveSuccessOnlyForCurrentRequest()
        {
            // Arrange
            Guid earlierRequestId = Guid.NewGuid();
            Guid currentRequestId = Guid.NewGuid();
            HealthDataState state = StartRemove(StartRemove(new(), earlierRequestId), currentRequestId);

            // Act
            HealthDataState staleState = HealthDataReducers.ReduceRemoveBcCancerScreeningLetterSuccessAction(
                state,
                new() { RequestId = earlierRequestId });
            HealthDataState currentState = HealthDataReducers.ReduceRemoveBcCancerScreeningLetterSuccessAction(
                state,
                new() { RequestId = currentRequestId });

            // Assert
            Assert.Equal(state, staleState);
            Assert.True(staleState.RemoveBcCancerScreeningLetter.IsLoading);
            Assert.False(currentState.RemoveBcCancerScreeningLetter.IsLoading);
        }

        /// <summary>
        /// Removal failure for the current removal is applied and for an earlier removal is ignored.
        /// </summary>
        [Fact]
        public void ShouldApplyRemoveFailureOnlyForCurrentRequest()
        {
            // Arrange
            Guid earlierRequestId = Guid.NewGuid();
            Guid currentRequestId = Guid.NewGuid();
            HealthDataState state = StartRemove(StartRemove(new(), earlierRequestId), currentRequestId);

            // Act
            HealthDataState staleState = HealthDataReducers.ReduceRemoveBcCancerScreeningLetterFailureAction(
                state,
                new() { RequestId = earlierRequestId, Error = Error });
            HealthDataState currentState = HealthDataReducers.ReduceRemoveBcCancerScreeningLetterFailureAction(
                state,
                new() { RequestId = currentRequestId, Error = Error });

            // Assert
            Assert.Equal(state, staleState);
            Assert.False(currentState.RemoveBcCancerScreeningLetter.IsLoading);
            Assert.Equal(Error, currentState.RemoveBcCancerScreeningLetter.Error);
        }

        private static HealthDataState StartLookup(HealthDataState state, Guid requestId)
        {
            return HealthDataReducers.ReduceLookupBcCancerScreeningLetterAction(state, new() { Phn = Phn, NoticeId = NoticeId, RequestId = requestId });
        }

        private static HealthDataState StartRemove(HealthDataState state, Guid requestId)
        {
            return HealthDataReducers.ReduceRemoveBcCancerScreeningLetterAction(state, new() { Phn = Phn, NoticeId = NoticeId, RequestId = requestId });
        }
    }
}
